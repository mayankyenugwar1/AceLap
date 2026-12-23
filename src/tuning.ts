// Relative chassis tuning, in garage order. Mass kg, grip, turn-in, rear breakaway,
// suspension frequency scale, aero grip, and boost thrust.
export const chassis=[
 [1380,1,1,1,1,.035,9.7],[1590,.978,.94,1.04,.88,.047,10.2],
 [1320,1.026,1.05,.96,1.08,.059,9.9],[1230,.982,1.1,1.13,.97,.027,9.3],
 [1410,1.046,1.02,.94,1.12,.075,10],[1450,1.009,.98,1.06,.96,.041,9.6],
 [1705,.966,.92,1.12,.85,.033,10.5],[1490,1.023,1.01,1,1.04,.056,10.1],
 [1520,1.055,1.09,.977,1.14,.082,10.6],[1300,1.045,1.14,1.05,1.19,.067,10],
 [1375,1.067,1.08,.94,1.16,.084,9.85],[1850,1.084,.97,.895,1.1,.112,11]
].map(([mass,grip,response,release,spring,aero,boost])=>({mass,grip,response,release,spring,aero,boost}))

export const surfaces={
 dry:{grip:1,drag:0,noise:184,volume:1,tint:0xe3e9ef,rough:.001},
 wet:{grip:.913,drag:.002,noise:445,volume:1.24,tint:0xbcd5e1,rough:.0015},
 concrete:{grip:.967,drag:.004,noise:251,volume:1.1,tint:0xdedcd7,rough:.002},
 gravel:{grip:.698,drag:.078,noise:576,volume:1.73,tint:0xad9881,rough:.014},
 grass:{grip:.623,drag:.101,noise:134,volume:1.47,tint:0x94a36a,rough:.011},
 sand:{grip:.548,drag:.151,noise:306,volume:1.56,tint:0xe0af73,rough:.018}
}
export type Surface=keyof typeof surfaces
export const shoulders:Surface[]=['concrete','sand','gravel','gravel','concrete','grass','concrete','concrete','grass']

// SI units. Front/rear distances are measured from the centre of mass.
export const tune={
 mass:1380,inertia:2190,front:1.19,rear:1.49,
 stiffnessF:116000,stiffnessR:137000,
 lateralLimit:17.8,steerIn:12,steerOut:19,
 acceleration:5.95,braking:10.25,reverseDelay:.32,
 gearSpeeds:[0,15,25,36,48,60,72,85,104],
 cameraSpring:23,cameraYaw:15
}
