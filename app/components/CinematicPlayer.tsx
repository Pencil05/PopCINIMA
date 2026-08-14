"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import Link from "next/link";
import {
  Captions,
  ChevronLeft,
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture,
  Play,
  RotateCcw,
  Settings,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { activeMarker, shouldPersistProgress } from "@/domain/playback";
import { SponsorPlacement } from "./SponsorPlacement";

type Playback = {
  movie: {
    id: string;
    title: string;
    poster: string | null;
    runtimeSeconds: number | null;
  };
  source: { type: string; url: string };
  tracks: { id: string; kind: string; language: string; label: string }[];
  markers: { kind: string; startSeconds: number; endSeconds: number }[];
  progress: { positionSeconds: number; completed: boolean };
  sessionId: string;
  expiresAt: string;
  demonstration?: boolean;
};
function time(value: number) {
  if (!Number.isFinite(value)) return "0:00";
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function CinematicPlayer({ slug }: { slug: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimer = useRef<number | null>(null);
  const lastPersist = useRef({ seconds: 0, at: Date.now() });
  const startupAt = useRef(performance.now());
  const buffering = useRef(0);
  const refreshTimer = useRef<number | null>(null);
  const refreshInFlight = useRef(false);
  const resumeAt = useRef<number | null>(null);
  const [data, setData] = useState<Playback | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState(-1);
  const [qualities, setQualities] = useState<
    { index: number; label: string }[]
  >([]);
  const [controls, setControls] = useState(true);
  const [menu, setMenu] = useState<"settings" | "captions" | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);
  const [hover, setHover] = useState<{ left: number; seconds: number } | null>(
    null,
  );
  const [ended, setEnded] = useState(false);

  const persist = useCallback(
    (force = false) => {
      const video = videoRef.current;
      if (!video || !data) return;
      const now = Date.now();
      if (
        !force &&
        !shouldPersistProgress({
          previousSeconds: lastPersist.current.seconds,
          currentSeconds: video.currentTime,
          elapsedMs: now - lastPersist.current.at,
        })
      )
        return;
      lastPersist.current = { seconds: video.currentTime, at: now };
      const body = JSON.stringify({
        slug,
        positionSeconds: video.currentTime,
        durationSeconds: video.duration,
      });
      if (force && navigator.sendBeacon)
        navigator.sendBeacon(
          "/api/playback/progress",
          new Blob([body], { type: "application/json" }),
        );
      else
        void fetch("/api/playback/progress", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body,
          keepalive: true,
        });
    },
    [data, slug],
  );
  const load = useCallback(
    async (renew = false) => {
      if (renew && refreshInFlight.current) return false;
      if (renew) {
        refreshInFlight.current = true;
        resumeAt.current = videoRef.current?.currentTime ?? null;
      }
      setLoading(true);
      if (!renew) setError("");
      try {
        const response = await fetch(
          `/api/playback/${encodeURIComponent(slug)}`,
          {
            cache: "no-store",
          },
        );
        const next = (await response.json()) as Playback & { error?: string };
        if (!response.ok) {
          setError(next.error ?? "Playback is unavailable");
          return false;
        }
        setData(next);
        return true;
      } catch {
        setError("Could not refresh playback authorization.");
        return false;
      } finally {
        refreshInFlight.current = false;
        setLoading(false);
      }
    },
    [slug],
  );
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    if (!data?.expiresAt) return;
    const delay = Math.max(
      1_000,
      new Date(data.expiresAt).getTime() - Date.now() - 60_000,
    );
    refreshTimer.current = window.setTimeout(() => void load(true), delay);
    return () => {
      if (refreshTimer.current) window.clearTimeout(refreshTimer.current);
    };
  }, [data?.expiresAt, load]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !data) return;
    const source = data.source;
    if (source.type.includes("mpegurl") && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startLevel: -1,
        capLevelToPlayerSize: true,
        maxBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(source.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_event, details) =>
        setQualities(
          details.levels.map((level, index) => ({
            index,
            label: level.height ? `${level.height}p` : `Level ${index + 1}`,
          })),
        ),
      );
      hls.on(Hls.Events.ERROR, (_event, detail) => {
        if (!detail.fatal) return;
        if (detail.type === Hls.ErrorTypes.NETWORK_ERROR) {
          if (!refreshInFlight.current) void load(true);
          else hls.startLoad();
        } else if (detail.type === Hls.ErrorTypes.MEDIA_ERROR)
          hls.recoverMediaError();
        else {
          setError("The stream could not recover.");
          hls.destroy();
        }
      });
    } else video.src = source.url;
    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [data]);
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT") return;
      const video = videoRef.current;
      if (!video) return;
      if ([" ", "k", "K"].includes(event.key)) {
        event.preventDefault();
        void (video.paused ? video.play() : video.pause());
      } else if (event.key === "ArrowRight") video.currentTime += 10;
      else if (event.key === "ArrowLeft") video.currentTime -= 10;
      else if (event.key.toLowerCase() === "m") {
        video.muted = !video.muted;
        setMuted(video.muted);
      } else if (event.key.toLowerCase() === "f") void toggleFullscreen();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") persist(true);
    };
    const onPageHide = () => persist(true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [persist]);
  function wake() {
    setControls(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (playing)
      hideTimer.current = window.setTimeout(() => {
        setControls(false);
        setMenu(null);
      }, 2600);
  }
  async function toggleFullscreen() {
    if (!document.fullscreenElement)
      await playerRef.current?.requestFullscreen();
    else await document.exitFullscreen();
    setFullscreen(Boolean(document.fullscreenElement));
  }
  async function pip() {
    const video = videoRef.current;
    if (!video || !("requestPictureInPicture" in video)) return;
    if (document.pictureInPictureElement) await document.exitPictureInPicture();
    else await video.requestPictureInPicture();
  }
  function chooseQuality(index: number) {
    setQuality(index);
    if (hlsRef.current) hlsRef.current.currentLevel = index;
  }
  function chooseTrack(track: Playback["tracks"][number] | null) {
    setSelectedTrack(track?.id ?? null);
    const hls = hlsRef.current;
    if (!hls) return;
    if (!track) {
      hls.subtitleTrack = -1;
      return;
    }
    const matching =
      data?.tracks.filter((item) => item.kind === track.kind) ?? [];
    const index = matching.findIndex((item) => item.id === track.id);
    if (track.kind === "SUBTITLE") hls.subtitleTrack = index;
    if (track.kind === "AUDIO") hls.audioTrack = index;
  }
  const marker = data ? activeMarker(data.markers, position) : null;
  if (error)
    return (
      <div className="player-fallback">
        <strong>Playback unavailable</strong>
        <p>{error}</p>
        <button
          className="button button-primary"
          type="button"
          onClick={() => void load()}
        >
          <RotateCcw size={17} /> Retry
        </button>
        <a href={`/movies/${slug}`}>Back to movie</a>
      </div>
    );
  return (
    <div
      ref={playerRef}
      className={`cinematic-player ${controls ? "controls-visible" : "controls-hidden"}`}
      onPointerMove={wake}
      onPointerDown={wake}
    >
      {/* HLS subtitle tracks are attached dynamically by hls.js. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        playsInline
        preload="metadata"
        poster={data?.movie.poster ?? undefined}
        onClick={(event) => {
          const video = event.currentTarget;
          void (video.paused ? video.play() : video.pause());
        }}
        onDoubleClick={(event) => {
          const video = event.currentTarget;
          const rect = video.getBoundingClientRect();
          video.currentTime +=
            event.clientX < rect.left + rect.width / 2 ? -10 : 10;
        }}
        onPlay={() => {
          setEnded(false);
          setPlaying(true);
          wake();
        }}
        onPause={() => {
          setPlaying(false);
          setControls(true);
          persist(true);
        }}
        onTimeUpdate={(event) => {
          setPosition(event.currentTarget.currentTime);
          persist();
        }}
        onDurationChange={(event) => setDuration(event.currentTarget.duration)}
        onLoadedMetadata={(event) => {
          if (data?.progress.positionSeconds)
            event.currentTarget.currentTime = data.progress.positionSeconds;
        }}
        onPlaying={() => {
          setLoading(false);
          if (data && data.sessionId !== "demo")
            void fetch("/api/playback/telemetry", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                sessionId: data.sessionId,
                startupMs: Math.round(performance.now() - startupAt.current),
                bufferingEvents: buffering.current,
              }),
            });
        }}
        onWaiting={() => {
          buffering.current += 1;
          setLoading(true);
        }}
        onEnded={() => {
          setEnded(true);
          setPlaying(false);
          persist(true);
        }}
        onError={() =>
          setError(
            "The media could not be decoded. Try again or check your connection.",
          )
        }
      />
      <div className="player-shade" aria-hidden="true" />
      <header className="player-header">
        <a href={`/movies/${slug}`} aria-label="Back to movie details">
          <ChevronLeft />
        </a>
        <div>
          <small>Now playing</small>
          <strong>{data?.movie.title ?? "Preparing your movie"}</strong>
        </div>
        <span>POPMOVIE</span>
      </header>
      {loading ? (
        <div className="player-loading" role="status">
          <i />
          <span>Preparing the best stream for your connection…</span>
        </div>
      ) : null}
      {marker ? (
        <button
          className="skip-marker"
          type="button"
          onClick={() => {
            if (videoRef.current)
              videoRef.current.currentTime = marker.endSeconds;
          }}
        >
          <SkipForward size={17} /> Skip {marker.kind.toLowerCase()}
        </button>
      ) : null}
      {ended ? (
        <div className="player-next">
          <small>Playback complete</small>
          <strong>Keep exploring PopMovie</strong>
          <Link className="button button-primary" href="/movies">
            Find your next movie
          </Link>
        </div>
      ) : null}
      {controls && !ended ? (
        <SponsorPlacement placementKey="player-companion" variant="companion" />
      ) : null}
      <div className="player-center-action" aria-hidden="true">
        {playing || ended ? null : <Play size={38} fill="currentColor" />}
      </div>
      <section className="player-controls" aria-label="Video controls">
        <div className="timeline-wrap">
          {hover ? (
            <div
              className="timeline-preview"
              style={{
                left: `${hover.left}%`,
                backgroundImage: data?.movie.poster
                  ? `linear-gradient(transparent, rgba(0,0,0,.8)), url(${data.movie.poster})`
                  : undefined,
              }}
            >
              <span>{time(hover.seconds)}</span>
            </div>
          ) : null}
          <input
            aria-label="Seek video"
            type="range"
            min="0"
            max={duration || 1}
            step=".1"
            value={position}
            style={
              {
                "--seek": `${duration ? (position / duration) * 100 : 0}%`,
              } as React.CSSProperties
            }
            onPointerMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const left = Math.min(
                100,
                Math.max(0, ((event.clientX - rect.left) / rect.width) * 100),
              );
              setHover({ left, seconds: (duration * left) / 100 });
            }}
            onPointerLeave={() => setHover(null)}
            onChange={(event) => {
              const value = Number(event.target.value);
              setPosition(value);
              if (videoRef.current) videoRef.current.currentTime = value;
            }}
          />
          <div className="timeline-markers">
            {data?.markers.map((item) => (
              <i
                key={item.kind}
                style={{
                  left: `${duration ? (item.startSeconds / duration) * 100 : 0}%`,
                }}
              />
            ))}
          </div>
        </div>
        <div className="control-row">
          <div>
            <button
              type="button"
              onClick={() => {
                const video = videoRef.current;
                if (video) void (video.paused ? video.play() : video.pause());
              }}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause /> : <Play fill="currentColor" />}
            </button>
            <button
              type="button"
              aria-label={muted ? "Unmute" : "Mute"}
              onClick={() => {
                const video = videoRef.current;
                if (!video) return;
                video.muted = !video.muted;
                setMuted(video.muted);
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <input
              className="volume-range"
              aria-label="Volume"
              type="range"
              min="0"
              max="1"
              step=".05"
              value={muted ? 0 : volume}
              onChange={(event) => {
                const value = Number(event.target.value);
                setVolume(value);
                setMuted(false);
                if (videoRef.current) {
                  videoRef.current.volume = value;
                  videoRef.current.muted = false;
                }
              }}
            />
            <span className="player-time">
              {time(position)} / {time(duration)}
            </span>
          </div>
          <div>
            <button
              type="button"
              aria-label="Subtitle and audio options"
              aria-expanded={menu === "captions"}
              onClick={() => setMenu(menu === "captions" ? null : "captions")}
            >
              <Captions />
            </button>
            <button
              type="button"
              aria-label="Playback settings"
              aria-expanded={menu === "settings"}
              onClick={() => setMenu(menu === "settings" ? null : "settings")}
            >
              <Settings />
            </button>
            <button
              type="button"
              aria-label="Picture in picture"
              onClick={() => void pip()}
            >
              <PictureInPicture />
            </button>
            <button
              type="button"
              aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={() => void toggleFullscreen()}
            >
              {fullscreen ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
      </section>
      {menu === "settings" ? (
        <div className="player-menu">
          <p>
            <Gauge size={15} /> Playback
          </p>
          <label>
            Speed
            <select
              value={speed}
              onChange={(event) => {
                const value = Number(event.target.value);
                setSpeed(value);
                if (videoRef.current) videoRef.current.playbackRate = value;
              }}
            >
              <option value=".5">0.5×</option>
              <option value=".75">0.75×</option>
              <option value="1">Normal</option>
              <option value="1.25">1.25×</option>
              <option value="1.5">1.5×</option>
              <option value="2">2×</option>
            </select>
          </label>
          <label>
            Quality
            <select
              value={quality}
              onChange={(event) => chooseQuality(Number(event.target.value))}
            >
              <option value="-1">Auto</option>
              {qualities.map((item) => (
                <option key={item.index} value={item.index}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      {menu === "captions" ? (
        <div className="player-menu">
          <p>
            <Captions size={15} /> Languages
          </p>
          <button
            type="button"
            aria-pressed={selectedTrack === null}
            onClick={() => chooseTrack(null)}
          >
            Subtitles off
          </button>
          {data?.tracks.map((track) => (
            <button
              type="button"
              key={track.id}
              aria-pressed={selectedTrack === track.id}
              onClick={() => chooseTrack(track)}
            >
              {track.label} · {track.kind.toLowerCase()}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
