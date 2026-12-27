import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, RefreshCw, Upload, X } from 'lucide-react';
import type { PrayerId } from '../types';
import {
  DEFAULT_PRAYERS,
  compareCarpetSignatures,
  computeImageSignature,
} from '../utils/domain';

interface PrayerMatModalProps {
  prayerId: PrayerId | null;
  carpetSignature: number[] | null;
  onSaveSignature: (sig: number[]) => void;
  onValidated: (prayerId: PrayerId) => void;
  onClose: () => void;
}

const SIMILARITY_THRESHOLD = 72;

export const PrayerMatModal: React.FC<PrayerMatModalProps> = ({
  prayerId,
  carpetSignature,
  onSaveSignature,
  onValidated,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [calibrating, setCalibrating] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');

  const prayerObj = DEFAULT_PRAYERS.find((p) => p.id === prayerId);
  const needsCalibration = !carpetSignature || calibrating;

  useEffect(() => {
    if (!prayerId) return;
    let active = true;

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
          setCameraError(null);
        })
        .catch(() => {
          if (active) {
            setCameraError(
              'Camera unavailable or permission denied. You can still upload a photo of your prayer mat below.'
            );
          }
        });
    } else {
      setCameraError('Camera API unavailable. Upload a photo of your prayer mat below.');
    }

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [prayerId]);

  if (!prayerId) return null;

  const processCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sig = computeImageSignature(canvas);

    if (needsCalibration) {
      onSaveSignature(sig);
      setCalibrating(false);
      setLastScore(null);
      setFeedback('Prayer mat registered! Now scan your mat to validate this prayer.');
      return;
    }

    const score = compareCarpetSignatures(sig, carpetSignature);
    setLastScore(score);
    if (score >= SIMILARITY_THRESHOLD) {
      setFeedback(`Match confirmed (${score}%). Validating ${prayerObj?.name || 'prayer'}...`);
      window.setTimeout(() => {
        onValidated(prayerId);
      }, 450);
    } else {
      setFeedback(
        `Similarity ${score}% (need ${SIMILARITY_THRESHOLD}%+). Point clearly at your registered prayer mat.`
      );
    }
  };

  const handleCaptureCamera = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return;
    canvas.width = 160;
    canvas.height = 120;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    processCanvas();
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = 160;
      canvas.height = 120;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      processCanvas();
    };
    img.src = URL.createObjectURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="soft-card animate-modal-pop w-full max-w-md p-6 space-y-4"
        style={{ boxShadow: 'var(--shadow-float)' }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent-rose)' }}>
              Offline Computer Vision
            </p>
            <h2 className="font-serif-display text-[26px] leading-tight" style={{ color: 'var(--ink-primary)' }}>
              Prayer Mat Scan — {prayerObj?.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>

        <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {needsCalibration
            ? 'First-time setup: show or upload your prayer mat to register its 48-bin RGB visual signature (100% offline).'
            : `Show your registered prayer mat to validate ${prayerObj?.name || 'this prayer'} (requires ≥ ${SIMILARITY_THRESHOLD}% match).`}
        </p>

        <div
          className="relative overflow-hidden rounded-2xl"
          style={{ backgroundColor: 'var(--bg-card-soft)', border: '1px solid var(--border-subtle)' }}
        >
          {cameraError ? (
            <div className="flex h-44 items-center justify-center p-4 text-center text-[12px]" style={{ color: 'var(--ink-secondary)' }}>
              {cameraError}
            </div>
          ) : (
            <video ref={videoRef} playsInline muted className="h-52 w-full object-cover" />
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {feedback && (
          <div
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12px] font-semibold"
            style={{
              backgroundColor:
                lastScore !== null && lastScore >= SIMILARITY_THRESHOLD
                  ? 'rgba(111, 155, 120, 0.16)'
                  : 'var(--accent-rose-soft)',
              color:
                lastScore !== null && lastScore >= SIMILARITY_THRESHOLD
                  ? 'var(--accent-sage)'
                  : 'var(--accent-rose)',
            }}
          >
            {lastScore !== null && lastScore >= SIMILARITY_THRESHOLD && (
              <CheckCircle2 size={15} className="shrink-0" />
            )}
            <span>{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {!cameraError && (
            <button
              type="button"
              onClick={handleCaptureCamera}
              className="flex-1 h-9 px-4 rounded-full flex items-center justify-center gap-1.5 text-[12px] font-semibold text-white cursor-pointer active:scale-[0.97] transition-transform"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Camera size={14} />
              <span>{needsCalibration ? 'Register Mat' : 'Scan Mat'}</span>
            </button>
          )}

          <label
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-[12px] font-semibold transition-colors hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: 'var(--bg-card-soft)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <Upload size={13} />
            <span>{needsCalibration ? 'Upload Mat Photo' : 'Verify via Photo'}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleUploadPhoto}
              className="hidden"
            />
          </label>

          {carpetSignature && !calibrating && (
            <button
              type="button"
              onClick={() => {
                setCalibrating(true);
                setFeedback('');
                setLastScore(null);
              }}
              className="h-9 px-3 rounded-full inline-flex items-center gap-1 text-[11.5px] font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <RefreshCw size={12} /> Recalibrate
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
