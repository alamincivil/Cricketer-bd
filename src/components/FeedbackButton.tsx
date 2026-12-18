import React, { useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import CorrectionModal from './CorrectionModal';

interface FeedbackButtonProps {
  playerId?: string;
  playerName?: string;
}

export default function FeedbackButton({ playerId, playerName }: FeedbackButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="fixed bottom-6 right-6 z-40"
      >
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="group flex items-center bg-flag-red-500 text-white px-4 py-3 rounded-full shadow-lg hover:bg-flag-red-600 transition-all duration-300 cursor-pointer"
        >
          <MessageSquare className="w-5 h-5 md:mr-2" />
          <span className="hidden md:inline font-bold uppercase tracking-widest text-xs">
            {t.feedback.suggestFull}
          </span>
          <span className="md:hidden ml-2 font-bold uppercase tracking-widest text-[10px]">
            {t.feedback.suggestShort}
          </span>
        </button>
      </motion.div>

      <CorrectionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        playerId={playerId}
        playerName={playerName}
      />
    </>
  );
}
