// Del Pozo Frutos, «Cimentación del Puente de Rande», ROP (1978),
// pp. 729–730. Figure 1 measures the shaft from the top of the footing.
// Nominal project levels for the silhouette, not a vertical datum for sailing.
export const footingLevel=9.5
export const shaftHeight=118.6
export const pylonTop=footingLevel+shaftHeight
export const portalTop=pylonTop+.32
export const warningLight=pylonTop+1.6
// The widening portal cuts into its two uprights. Leave the joint hidden
// even on the inboard edge, where the curved soffit sits highest.
export const sidePostTop=pylonTop-5.2
