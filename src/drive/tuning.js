// Sürüş hissi ayarları (birim: m, sn, rad). Sürüş ajanının dosyası.
export const T = {
  // hız
  maxSpeed: 33, accel: 17, brake: 34, reverseMax: 9, coast: 7, cornerScrub: 0.05, slopeEffect: 14, overDecel: 11,
  // direksiyon: tam direksiyonda dönüş (düşük / yüksek hız), tepki hızları (1/sn)
  turnLow: 2.5, turnHigh: 1.42, steerResp: 20, yawResp: 13, yawRespDrift: 9, yawRespAir: 4, airTurn: 0.45,
  // yanal tutuş (1/sn): büyük = raya oturur, küçük = kayar
  grip: 8.5, driftGrip: 5.2, driftGripStart: 2.4, surface: { asfalt: 1, toprak: 0.92, kar: 0.84 },
  // drift: dönüş = taban + direksiyon * aralık (en az driftMin). Dışa kırınca açılır, içe kırınca daralır
  driftMinSpeed: 15, driftBase: 1.12, driftSteer: 0.78, driftMin: 0.34, driftSlow: 0.02, driftExit: 0.4,
  driftLevels: [0.7, 1.6, 2.7], driftBoost: [0.42, 0.85, 1.4], driftNitro: [0.05, 0.12, 0.2], driftFill: 0.24, // drift sürerken saniyede dolan nitro, bırakınca kademe ödülü
  boostSpeed: 13, boostAccel: 46,
  nitroSpeed: 12, nitroDrain: 0.34, nitroAccel: 40, nitroKick: 2.5,
  offroad: 0.62, offroadNitro: 0.85, offroadDecel: 17,
  gravity: 30, maxLaunch: 11, climbRate: 16, landBoostAir: 0.45,
  // bariyer
  kartRadius: 0.95, wallBounce: 0.26, wallScrape: 3, wallLoss: 0.016, wallLossMax: 0.42, wallAlign: 9, wallAlignMax: 5, wallFloor: 9, // wallFloor: bariyer boyunca en düşük hız
  // kalkış hızı ve havada numara
  startWindow: 0.35, startBoost: 0.8, trickAir: 0.12, trickBoost: 0.6, trickNitro: 0.1,
  // görünmez yardım (input.assist 0..1 ile çarpılır)
  assistTime: 0.6, assistWall: 0.16, assistWallMax: 0.95, assistEdge: 0.07, assistEdgeMax: 0.36, assistFollow: 0.28,
  // rüzgâr altı
  slipDist: 16, slipWidth: 2.0, slipTime: 1.0, slipBoost: 0.9, slipTop: 1.6,
  // kart-kart: genişlik/boy (merkezler arası temas), itiş
  bumpW: 1.55, bumpL: 2.15, bumpPush: 0.4, bumpBounce: 1.3,
  chuteTop: 0.7, // paraşüt takılıyken en yüksek hız çarpanı
  stuckTime: 0.8, respawnTime: 3.2,
};
