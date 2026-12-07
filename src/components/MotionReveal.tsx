import React from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  resolveRevealMotion,
  type RevealVariant,
} from '../utils/motionPresets'

export interface MotionRevealProps {
  children?: React.ReactNode
  variant?: RevealVariant
  delay?: number
  duration?: number
  distance?: number
  amount?: 'some' | 'all' | number
  once?: boolean
  className?: string
  fill?: boolean
}

export default function MotionReveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  duration = 0.65,
  distance = 18,
  amount = 'some',
  once = true,
  className = '',
  fill = false,
}: MotionRevealProps) {
  const prefersReduced = useReducedMotion() ?? false
  const motionConfig = resolveRevealMotion({
    variant,
    delay,
    duration,
    distance,
    amount,
    once,
    reducedMotion: prefersReduced,
  })

  const classes = [
    'motion-reveal',
    fill ? 'motion-reveal--fill' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={classes}
        data-framer-reveal={variant}
        initial={motionConfig.initial}
        whileInView={motionConfig.whileInView}
        viewport={motionConfig.viewport}
        transition={motionConfig.transition}
      >
        {children}
      </motion.div>
    </MotionConfig>
  )
}
