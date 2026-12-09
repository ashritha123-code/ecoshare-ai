'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, ShieldCheck, HeartHandshake, ArrowRight } from 'lucide-react';

interface OnboardingProps {
  onFinish: () => void;
}

const slides = [
  {
    title: 'Redistribute and Reduce Waste',
    desc: 'Donating items you do not need—especially surplus food, books, medicines, and clothing—helps others and saves the planet.',
    icon: Globe,
    color: 'text-emerald-500 bg-emerald-500/10'
  },
  {
    title: 'Safe Approval Workflows',
    desc: 'To protect your privacy, contact details, chat lines, and live mapping remain fully locked until the donor accepts the request.',
    icon: ShieldCheck,
    color: 'text-blue-500 bg-blue-500/10'
  },
  {
    title: 'Support NGOs & Communities',
    desc: 'NGOs and administrators moderate listings and manage reports to maintain a trustworthy sharing environment.',
    icon: HeartHandshake,
    color: 'text-amber-500 bg-amber-500/10'
  }
];

export default function Onboarding({ onFinish }: OnboardingProps) {
  const [index, setIndex] = useState(0);
  const current = slides[index];
  const Icon = current.icon;

  const handleNext = () => {
    if (index < slides.length - 1) {
      setIndex(index + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-white dark:bg-darkBg text-neutral-900 dark:text-white transition-colors duration-300">
      
      {/* Skip Button */}
      <div className="flex justify-end">
        <button 
          onClick={onFinish}
          className="text-sm font-semibold text-neutral-400 hover:text-emerald-500 transition-colors"
        >
          Skip
        </button>
      </div>

      {/* Slide Content */}
      <div className="max-w-md mx-auto flex-1 flex flex-col justify-center items-center text-center px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -50, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center"
          >
            <div className={`p-6 rounded-3xl mb-6 ${current.color}`}>
              <Icon className="w-16 h-16" />
            </div>
            
            <h2 className="text-2xl font-black tracking-tight mb-3">
              {current.title}
            </h2>
            
            <p className="text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed max-w-sm">
              {current.desc}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Indicators */}
        <div className="flex space-x-2 mt-8">
          {slides.map((_, idx) => (
            <div 
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${idx === index ? 'w-6 bg-emerald-500' : 'w-2 bg-neutral-200 dark:bg-neutral-800'}`}
            />
          ))}
        </div>
      </div>

      {/* Button deck */}
      <div className="max-w-md mx-auto w-full pb-8 px-4">
        <button
          onClick={handleNext}
          className="w-full bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/20 transition-all"
        >
          <span>{index === slides.length - 1 ? 'Get Started' : 'Continue'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
}
