// ═══════════════════════════════════════════════════════════════════
// AETHER — Explainable Physics Data
// Maps physics concepts/quantities to their LaTeX equations and descriptions.
// ═══════════════════════════════════════════════════════════════════

export const PHYSICS_EQUATIONS = {
  schwarzschildRadius: {
    title: 'Schwarzschild Radius',
    latex: 'r_s = \\frac{2GM}{c^2}',
    variables: [
      { symbol: 'G', meaning: 'Gravitational constant' },
      { symbol: 'M', meaning: 'Mass of the black hole' },
      { symbol: 'c', meaning: 'Speed of light' },
    ],
    description: 'The radius of the event horizon for a non-rotating black hole. Any object that comes closer than this radius cannot escape, as the escape velocity exceeds the speed of light.',
  },
  timeDilation: {
    title: 'Gravitational Time Dilation',
    latex: '\\frac{d\\tau}{dt} = \\sqrt{1 - \\frac{r_s}{r}}',
    variables: [
      { symbol: '\\tau', meaning: 'Proper time of observer' },
      { symbol: 't', meaning: 'Coordinate time (distant observer)' },
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
      { symbol: 'r', meaning: 'Distance from singularity' },
    ],
    description: 'The ratio of time passing for an observer at distance r compared to a distant observer. As r approaches the event horizon, time slows down and approaches zero.',
  },
  redshift: {
    title: 'Gravitational Redshift',
    latex: 'z = \\frac{1}{\\sqrt{1 - \\frac{r_s}{r}}} - 1',
    variables: [
      { symbol: 'z', meaning: 'Redshift factor' },
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
      { symbol: 'r', meaning: 'Distance from singularity' },
    ],
    description: 'The shift in frequency of light escaping the gravitational well. As light climbs out, it loses energy, shifting towards the red end of the spectrum.',
  },
  escapeVelocity: {
    title: 'Escape Velocity',
    latex: 'v_{esc} = c \\sqrt{\\frac{r_s}{r}}',
    variables: [
      { symbol: 'v_{esc}', meaning: 'Escape velocity' },
      { symbol: 'c', meaning: 'Speed of light' },
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
      { symbol: 'r', meaning: 'Distance from singularity' },
    ],
    description: 'The minimum velocity required to escape the gravitational pull of the black hole from a given distance r.',
  },
  isco: {
    title: 'Innermost Stable Circular Orbit (ISCO)',
    latex: 'r_{ISCO} = 3r_s = \\frac{6GM}{c^2} \\text{ (Schwarzschild)}',
    variables: [
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
      { symbol: 'G', meaning: 'Gravitational constant' },
      { symbol: 'M', meaning: 'Mass' },
    ],
    description: 'The smallest possible radius for a stable circular orbit around a black hole. Inside this orbit, matter inevitably spirals into the event horizon. For a rotating (Kerr) black hole, this radius depends on the spin and orbit direction.',
  },
  photonSphere: {
    title: 'Photon Sphere',
    latex: 'r_{ph} = 1.5r_s = \\frac{3GM}{c^2}',
    variables: [
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
    ],
    description: 'A spherical region of space where gravity is strong enough that photons (light) are forced to travel in orbits. An observer situated here could see the back of their own head.',
  },
  deflectionAngle: {
    title: 'Light Deflection Angle',
    latex: '\\alpha \\approx \\frac{2r_s}{b}',
    variables: [
      { symbol: '\\alpha', meaning: 'Deflection angle' },
      { symbol: 'r_s', meaning: 'Schwarzschild radius' },
      { symbol: 'b', meaning: 'Impact parameter' },
    ],
    description: 'The angle by which light from a distant source is bent when passing near a massive body. This is the weak-field approximation (Einstein 1915).',
  },
};
