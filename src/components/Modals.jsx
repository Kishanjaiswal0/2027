import React, { useEffect, useState } from 'react';
import { CONFIG } from '../config';
import { useAppStore } from '../store';

export default function Modals() {
  const activePhoto = useAppStore((s) => s.activePhoto);
  const openPhoto = useAppStore((s) => s.openPhoto);
  const closePhoto = useAppStore((s) => s.closePhoto);
  const letterOpen = useAppStore((s) => s.letterOpen);
  const closeLetter = useAppStore((s) => s.closeLetter);
  const wishToast = useAppStore((s) => s.wishToast);
  const speech = useAppStore((s) => s.speech);
  const clearSpeech = useAppStore((s) => s.clearSpeech);
  const finalBanner = useAppStore((s) => s.finalBanner);
  const setScene = useAppStore((s) => s.setScene);
  const triggerHeartBurst = useAppStore((s) => s.triggerHeartBurst);

  const [sealed, setSealed] = useState(true);

  useEffect(() => {
    if (letterOpen) setSealed(true);
  }, [letterOpen]);

  const photoIndex = activePhoto
    ? CONFIG.photos.findIndex((p) => p.id === activePhoto.id)
    : -1;
  const totalPhotos = CONFIG.photos.length;
  const goPrev = () => {
    if (photoIndex < 0) return;
    openPhoto(CONFIG.photos[(photoIndex - 1 + totalPhotos) % totalPhotos]);
  };
  const goNext = () => {
    if (photoIndex < 0) return;
    openPhoto(CONFIG.photos[(photoIndex + 1) % totalPhotos]);
  };

  return (
    <>
      {/* Speech bubble for cake cutting */}
      {speech && (
        <div className="speech-bubble" onClick={clearSpeech} key={speech.id}>
          <div className="speech-speaker">{speech.speaker}</div>
          <p>{speech.text}</p>
        </div>
      )}

      {/* Wish toast */}
      {wishToast && (
        <div className="wish-toast" key={wishToast.id}>
          {wishToast.text}
        </div>
      )}

      {/* Full-Screen Photo Viewer Modal with Previous, Next & Close */}
      {activePhoto && (
        <div className="modal-backdrop photo-fullscreen" onClick={closePhoto}>
          <div className="photo-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closePhoto} aria-label="Close photo">
              ✕
            </button>
            <div className="photo-frame">
              <img src={activePhoto.src} alt={activePhoto.title} />
            </div>
            <div className="photo-meta">
              <span className="photo-date">
                {activePhoto.date} ({photoIndex + 1} / {totalPhotos})
              </span>
              <h3>{activePhoto.title}</h3>
              <p>{activePhoto.note}</p>
            </div>
            <div className="photo-nav">
              <button className="btn-navy btn-nav" onClick={goPrev}>
                ‹ Previous
              </button>
              <button className="btn-navy btn-nav" onClick={goNext}>
                Next ›
              </button>
              <button className="btn-gold btn-nav-close" onClick={closePhoto}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sealed Love Letter Modal */}
      {letterOpen && (
        <div className="modal-backdrop" onClick={closeLetter}>
          <div className="letter-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeLetter} aria-label="Close letter">
              ✕
            </button>

            {sealed ? (
              <div className="envelope-card">
                <div className="envelope-art">
                  <div className="wax-seal">♥</div>
                </div>
                <h3>{CONFIG.letter.title}</h3>
                <p className="envelope-hint">Sealed with love for {CONFIG.names.partner}</p>
                <button
                  className="btn-gold"
                  onClick={() => {
                    setSealed(false);
                    triggerHeartBurst('hug');
                  }}
                >
                  Break the wax seal
                </button>
              </div>
            ) : (
              <div className="letter-paper">
                <h3>{CONFIG.letter.greeting}</h3>
                {CONFIG.letter.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                <div className="letter-sign">
                  <span>{CONFIG.letter.signOff}</span>
                  <strong>{CONFIG.letter.signature}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Balcony Finale Banner */}
      {finalBanner && (
        <div className="final-banner">
          <p className="final-line">“{CONFIG.copy.balconyFinalLine}”</p>
          <span className="final-sub">{CONFIG.copy.balconySub}</span>
          <button
            className="btn-navy btn-replay"
            onClick={() => {
              useAppStore.getState().startAgain();
            }}
          >
            ↺ {CONFIG.ui.startAgain}
          </button>
          <button
            className="btn-ghost"
            onClick={() => useAppStore.getState().startStory()}
          >
            Replay our story ♥
          </button>
        </div>
      )}
    </>
  );
}
