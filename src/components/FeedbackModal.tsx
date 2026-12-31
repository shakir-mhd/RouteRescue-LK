'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Star } from 'lucide-react';
import { friendlyError, submitReview, type SecureIncident } from '@/utils/secureApi';

const TAGS = ['Fast arrival', 'Good repair', 'Friendly', 'Fair price', 'Clear updates'];
const WORDS = ['', 'Very poor', 'Poor', 'Okay', 'Good', 'Excellent'];

interface FeedbackModalProps {
  request: SecureIncident;
  garageName: string;
  onClose: () => void;
  onSaved: () => void;
}

// Show it only while it is needed: {request && <FeedbackModal ... />}
export default function FeedbackModal({ request, garageName, onClose, onSaved }: FeedbackModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating first.');
    setBusy(true);
    setError('');
    try {
      await submitReview({ requestId: request.id, garageId: String(request.mechanicId), rating, tags, comment });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="review-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl backdrop:bg-slate-950/80"
    >
      {saved ? (
        <div role="status" className="space-y-4 text-center">
          <Check size={44} className="mx-auto text-emerald-400" />
          <h2 id="review-title" className="text-xl font-bold">Thank you</h2>
          <p className="text-sm text-slate-300">Your review helps other drivers choose a garage.</p>
          <button type="button" autoFocus onClick={onClose} className="min-h-12 w-full cursor-pointer rounded-xl bg-accent-orange text-sm font-bold text-slate-950 hover:bg-orange-400">
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="text-center">
            <h2 id="review-title" className="text-xl font-bold">How was {garageName}?</h2>
            <p className="mt-1 text-sm text-slate-400">Your first name and review will be public.</p>
          </div>

          <fieldset>
            <legend className="sr-only">Star rating</legend>
            <div className="flex justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                <label key={star} className="cursor-pointer rounded-lg p-1.5 has-focus-visible:ring-2 has-focus-visible:ring-amber-400">
                  <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => setRating(star)} className="sr-only" />
                  <span className="sr-only">{star} {star === 1 ? 'star' : 'stars'}</span>
                  <Star size={36} className={`transition ${rating >= star ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}`} />
                </label>
              ))}
            </div>
            <p className="h-5 text-center text-sm font-semibold text-amber-300">{WORDS[rating]}</p>
          </fieldset>

          <div className="flex flex-wrap justify-center gap-2">
            {TAGS.map((tag) => {
              const on = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTags(on ? tags.filter((t) => t !== tag) : [...tags, tag])}
                  className={`min-h-10 cursor-pointer rounded-full border px-4 text-sm font-medium ${
                    on ? 'border-amber-400 bg-amber-400/15 text-amber-200' : 'border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <label className="block space-y-1.5 text-sm text-slate-300">
            <span>Comment (optional)</span>
            <textarea
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 p-3 text-base text-slate-100 focus:border-amber-500 focus:outline-none"
            />
          </label>

          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}

          <div className="flex gap-3">
            <button type="button" onClick={onClose} disabled={busy} className="min-h-12 flex-1 cursor-pointer rounded-xl border border-slate-700 text-sm font-semibold hover:bg-slate-800">
              Not now
            </button>
            <button type="submit" disabled={busy} className="min-h-12 flex-1 cursor-pointer rounded-xl bg-accent-orange text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-60">
              {busy ? 'Sending...' : 'Send review'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
