// The calm bar. Each limit is explained in docs/musicality.md. On its own, so the
// editor can name a limit without loading the checker (musicality.ts).
export const calm={
  duplicateVoices:0, sharedPitchVoices:.02, pitchesPerVoice:1.5, order:.8,
  semitoneClusters:.02, minorNinthClusters:.05, mudClusters:.05, bedRubClusters:.1,
  roughnessP95:.6, outsideHarmony:.05,
  perSecondMean:3, betweenP95:5, betweenSparse:.8, silence:.25,
  chordMin:40
}
