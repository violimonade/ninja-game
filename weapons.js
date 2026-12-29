// Weapon mechanics share the arena, upgrade, and save state in index.html.
const SABER_BASE_REACH = 112;
const SABER_RANGE_UNIT = 12;
const SABER_HALF_WIDTH = 19;
const SABER_EXTENSION = 105;
const SHIELD_BASE_REACH = 100;
const SHIELD_RANGE_UNIT = 12;
const SHIELD_BASE_HALF_WIDTH = 31;
const SHIELD_WIDTH_PER_PICK = 12;
const SHIELD_DAMAGE_PER_PICK = 0.05;
const SHIELD_BOSS_DAMAGE_MULTIPLIER = 4;
const SHIELD_BURST_SPREAD = 0.28;
const SHIELD_RETRACT_TIME = 0.08;
const SHIELD_SHOCKWAVE_RANGE = 205;
const SHIELD_SHOCKWAVE_SPEED = 650;
const SHIELD_SHOCKWAVE_ANGLE = Math.PI / 6;
const SHIELD_SHOCKWAVE_DAMAGE = 1.5;
const BOMB_BASE_RADIUS = 82;
const BOMB_RANGE_UNIT = 12;
const BOMB_BURST_LAUNCH_DELAY = 0.06;
const BOMB_CLUSTER_TRAVEL_SCALE = 0.8;
const BOMB_JUMP_MIN_ARC_HEIGHT = 28;
const BOMB_MAX_BOUNCE_HEIGHT = 42;
const BOMB_BOUNCE_HEIGHT_SCALE = 0.7;
const BOMB_BOUNCE_MIN_DURATION = 0.48;
const BOW_QUICK_DRAW_LIMIT = 0.75;
const BOW_FULL_DRAW_TIME = 2.25;
const BOW_SUPERCHARGE_TIME = 3;
const BIGGER_ARROW_WIDTH_PER_PICK = 0.25;
const PROJECTILE_PATH = Symbol("projectilePath");
const BIGGER_BOMBS_DAMAGE_PER_PICK = 0.05;
const BARRIER_BASE_RADIUS = 88;
const BARRIER_RADIUS_PER_PICK = 12;
const BARRIER_PICK_VALUE = 0.5;
const BARRIER_TICK_DAMAGE_SCALE = 0.5;
const BARRIER_TICK_INTERVAL = 0.5;
const RAMPAGE_KILL_CHANCE = 0.02;
const GUARDIAN_STRIKE_KILL_CHANCE = 0.03;
const GUARDIAN_SHIELD_FRACTION = 0.15;
const GUARDIAN_SHIELD_DURATION = 4;
const KATANA_SWIRL_DAMAGE_SCALE = 1.5;
const THUNDERING_CHANCE_PER_PICK = 0.05;
const THUNDERING_BASE_RICOCHETS = 3;
const RADIANCE_HEAL_FRACTION = 0.1;
const MAX_WEAPON_HIT_EFFECTS = 42;
const WEAPON_UPGRADE_STATS = new Set(["rampage", "multishot", "supercharge", "split", "biggerArrows", "marking", "xFactor",
  "jump", "explosionRange", "biggerBombs", "fragments", "barrier", "thundering", "biggerShield"]);
let bombs = [];
let saberEffects = [];
let weaponHitEffects = [];
let shieldAttacks = [];

function weaponUpgradeDescription(id, amount, owner) {
  const total = owner[id] + amount;
  switch (id) {
    case "swirling": return `${formatNumber(total * 100)}% chance to strike in a full circle for ${KATANA_SWIRL_DAMAGE_SCALE}× damage and knock enemies back.`;
    case "rampage": return `${RAMPAGE_KILL_CHANCE * 100}% on kill to attack 30% faster for ${total}s.`;
    case "guardianStrike": return `+${formatNumber(amount * 100)}% damage reduction. On kill, ${GUARDIAN_STRIKE_KILL_CHANCE * 100}% chance for a ${GUARDIAN_SHIELD_FRACTION * 100}% max-health shield for ${GUARDIAN_SHIELD_DURATION}s.`;
    case "multishot": return `+${amount * 2} arrows per side at mid charge, +${amount * 4} at full charge.`;
    case "supercharge": return `Hold for ${BOW_SUPERCHARGE_TIME}s for ${formatNumber(total)}× damage and double full-draw pierce.`;
    case "split": return `Hit an enemy to launch ${total} arrows in a cone at half the shot's damage.`;
    case "biggerArrows": return `+${formatNumber(amount * BIGGER_ARROW_WIDTH_PER_PICK * 100)}% of base arrow width for hits and aiming.`;
    case "charming": return `${formatNumber(total * 100)}% on kill to revive a zombie as an ally at full health. Bosses are immune.`;
    case "thundering": return `${formatNumber(thunderingChance(total) * 100)}% on hit. Lightning deals 1× damage and jumps to ${thunderingRicochets(total)} more enemies.`;
    case "radiance": return `${formatNumber(total * 100)}% on hit to release a golden wave and heal yourself for ${RADIANCE_HEAL_FRACTION * 100}% max HP.`;
    case "marking": return `Dash through foes to make them take ${formatNumber(total)}× damage from all sources for 4s.`;
    case "xFactor": return total === amount ? "Dash hits create an X slash that deals your damage." : `+${amount * 16} px to each X slash.`;
    case "jump": return `+${amount} slow ground ${amount === 1 ? "bounce" : "bounces"}. Bombs explode on every landing.`;
    case "explosionRange": return `+${amount * BOMB_RANGE_UNIT} px explosion radius.`;
    case "biggerBombs": {
      const damage = amount * BIGGER_BOMBS_DAMAGE_PER_PICK * 100;
      const slowdown = (1 - bombThrowSpeedMultiplier(total)) * 100;
      return `+${formatNumber(damage)}% bomb damage and a bigger shell. ${formatNumber(slowdown)}% slower throws in total.`;
    }
    case "biggerShield": {
      const slowdown = (1 - shieldBashSpeedMultiplier(total)) * 100;
      return `+${amount * SHIELD_WIDTH_PER_PICK} px bash width and +${formatNumber(amount * SHIELD_DAMAGE_PER_PICK * 100)}% damage. ${formatNumber(slowdown)}% slower bashes in total.`;
    }
    case "shockwave": return `${formatNumber(total * 100)}% per bash to launch a wave that deals ${SHIELD_SHOCKWAVE_DAMAGE}× damage and knocks enemies back.`;
    case "fragments": return `+${amount} fragments that travel twice the blast radius.`;
    case "clusters": return "Replace fragments with small bombs that land near the main blast.";
    case "splitting": return "Each main bomb bounce throws two smaller bombs sideways.";
    case "barrier": return `${barrierRadius(total)} px radius. Deals 1× damage on entry and ${BARRIER_TICK_DAMAGE_SCALE}× every ${BARRIER_TICK_INTERVAL}s inside.`;
    default: return "";
  }
}

function bowShotStats(owner, seconds) {
  const fullDrawPierce = (owner.pierce * 3 + 3) * 2;
  if (owner.supercharge > 0 && seconds >= BOW_SUPERCHARGE_TIME - 1e-8) {
    return { damage: owner.supercharge, speed: 1.65, pierce: fullDrawPierce * 2, sides: owner.multishot * 4, label: "SUPERCHARGED" };
  }
  if (seconds >= BOW_FULL_DRAW_TIME - 1e-8) {
    return { damage: 2, speed: 1.5, pierce: fullDrawPierce, sides: owner.multishot * 4, label: "FULL DRAW" };
  }
  if (seconds > BOW_QUICK_DRAW_LIMIT + 1e-8) {
    const pierce = (Math.floor(owner.pierce * 1.5) + 1) * 2;
    return { damage: 1.5, speed: 1.1, pierce, sides: owner.multishot * 2, label: "MID DRAW" };
  }
  return { damage: 1, speed: 0.62, pierce: owner.pierce, sides: 0, label: "QUICK SHOT" };
}

function bowChargeLimit(owner) {
  return owner.supercharge > 0 ? BOW_SUPERCHARGE_TIME : BOW_FULL_DRAW_TIME;
}

function bowArrowWidthScale(owner) {
  return 1 + owner.biggerArrows * BIGGER_ARROW_WIDTH_PER_PICK;
}

function bowArrowSize(owner, baseRadius = 5) {
  const widthScale = bowArrowWidthScale(owner);
  return { radius: baseRadius * widthScale, widthScale };
}

function holdBow(owner, target, dt, source) {
  if (owner.health <= 0 || owner.attackCharges <= 0) return;
  if (owner.bowCharge?.source !== source) owner.bowCharge = { source, seconds: 0, target };
  const charge = owner.bowCharge;
  charge.seconds = Math.min(bowChargeLimit(owner), charge.seconds + dt);
  charge.target = target;
}

function releaseBow(owner, source, target) {
  const charge = owner.bowCharge;
  if (charge?.source !== source) return;
  owner.bowCharge = null;
  fireBowShot(target ?? charge.target, owner, charge.seconds);
}

function fireBowShot(target, owner, seconds) {
  if (state !== "playing" || owner.health <= 0 || owner.attackCharges <= 0) return;
  owner.attackCharges--;
  owner.rechargeTimer = 0;
  owner.bowAngle = Math.atan2(target.y - owner.y, target.x - owner.x);
  const shot = bowShotStats(owner, seconds);
  const arrowSize = bowArrowSize(owner);
  const addArrow = (angle, lane) => {
    const arrow = new ThrowingStar(owner.x, owner.y, target.x, target.y, angle, lane, 0, owner, arrowSize);
    arrow.speed *= shot.speed;
    arrow.vx *= shot.speed;
    arrow.vy *= shot.speed;
    arrow.damage *= shot.damage;
    arrow.piercesLeft = shot.pierce;
    stars.push(arrow);
  };
  for (let lane = 0; lane <= owner.moreProjectiles; lane++) addArrow(0, (lane - owner.moreProjectiles / 2) * 16);
  for (let i = 1; i <= shot.sides; i++) {
    const angle = 0.58 * i / shot.sides;
    addArrow(-angle, 0);
    addArrow(angle, 0);
  }
}

function splitBowArrow(zombie, parent, contact, owner) {
  const direction = Math.atan2(contact.vy, contact.vx);
  for (let i = 0; i < owner.split; i++) {
    const angle = direction + 0.2 * (2 * i - (owner.split - 1)) / Math.max(1, owner.split - 1);
    const arrow = new ThrowingStar(zombie.x, zombie.y, zombie.x + 1, zombie.y, angle, 0, 0, owner, parent);
    arrow.speed = parent.speed;
    arrow.vx = Math.cos(angle) * arrow.speed;
    arrow.vy = Math.sin(angle) * arrow.speed;
    arrow.damage = parent.damage * 0.5;
    arrow.criticalHit = parent.criticalHit;
    arrow.knockback = parent.knockback;
    arrow.piercesLeft = parent.piercesLeft;
    arrow.ricochetsLeft = parent.ricochetsLeft;
    arrow.bouncesLeft = parent.bouncesLeft;
    arrow.x = arrow.bouncesLeft > 0 ? clamp(zombie.x, arrow.radius, WIDTH - arrow.radius) : zombie.x;
    arrow.y = arrow.bouncesLeft > 0 ? clamp(zombie.y, arrow.radius, HEIGHT - arrow.radius) : zombie.y;
    arrow.canTriggerChain = false;
    arrow.hitZombieIds.add(zombie.id);
    stars.push(arrow);
  }
}

function projectileTargets(projectile) {
  const path = projectile[PROJECTILE_PATH];
  if (!path) return [];
  const crossed = [];
  const crossedIds = new Set();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const dx = path[i].x - from.x;
    const dy = path[i].y - from.y;
    const length = Math.hypot(dx, dy);
    if (!length) continue;
    const vx = dx / length;
    const vy = dy / length;
    const segment = [];
    for (const zombie of zombies) {
      if (!isHostileZombie(zombie) || projectile.hitZombieIds.has(zombie.id) || crossedIds.has(zombie.id)) continue;
      const x = zombie.x - from.x;
      const y = zombie.y - from.y;
      const along = x * vx + y * vy;
      const side = y * vx - x * vy;
      const radius = zombie.radius + projectile.radius;
      const contact = radius * radius - side * side;
      if (contact < 0) continue;
      const chord = Math.sqrt(contact);
      if (along + chord < 0 || along - chord > length) continue;
      const distance = Math.max(0, along - chord);
      segment.push({ zombie, distance, x: from.x + vx * distance, y: from.y + vy * distance, vx, vy });
      crossedIds.add(zombie.id);
    }
    segment.sort((a, b) => a.distance - b.distance);
    for (const hit of segment) crossed.push(hit);
  }
  return crossed;
}

function hitWithBlade(zombie, owner, bossMultiplier, dx, dy, angle, damageScale = 1) {
  if (!isHostileZombie(zombie)) return;
  const isBoss = zombie.type === "boss";
  applyStatusEffects(zombie, owner);
  const critical = owner.criticalHit > 0 && Math.random() < owner.criticalHit;
  const damage = owner.damage * damageScale * (isBoss ? bossMultiplier : 1);
  const meleeReach = owner.weapon === "shield" ? shieldReach(owner) : bossMultiplier === 3 ? saberReach(owner) : owner.katanaReach;
  const reach = isBoss ? clamp(Math.hypot(dx, dy) - zombie.radius * 0.72, owner.radius, meleeReach) : 0;
  const contact = isBoss ? offsetTarget(owner, angle, reach) : null;
  damageZombie(zombie, damage * (critical ? CRITICAL_DAMAGE_MULTIPLIER : 1), owner, {
    critical, contact, direction: isBoss ? angle + Math.PI / 2 : null, weaponHit: true
  });
  if (!isBoss && isHostileZombie(zombie)) {
    const overlap = dx === 0 && dy === 0;
    knockBackZombie(zombie, owner.knockback, overlap ? Math.cos(angle) : dx, overlap ? Math.sin(angle) : dy);
    if (owner.stunning > 0) zombie.stunTimer = Math.max(zombie.stunTimer || 0, owner.stunning);
  }
  if (!critical && !isBoss) spawnBlood(zombie.x, zombie.y, 6, "#8f1722");
  if (settings.screenShake) shakeTime = Math.max(shakeTime, 0.04);
}

function thunderingChance(rank) {
  return Math.min(1, rank * THUNDERING_CHANCE_PER_PICK);
}

function thunderingRicochets(rank) {
  return THUNDERING_BASE_RICOCHETS + rank - 1;
}

function triggerWeaponHitUpgrades(zombie, owner) {
  if (owner.thundering > 0 && Math.random() < thunderingChance(owner.thundering)) {
    strikeWithLightning(zombie, owner);
  }
  if (owner.radiance > 0 && owner.health > 0 && Math.random() < owner.radiance) {
    owner.health = Math.min(owner.maxHealth, owner.health + owner.maxHealth * RADIANCE_HEAL_FRACTION);
    addWeaponHitEffect({ kind: "radiance", x: zombie.x, y: zombie.y }, 0.7);
  }
}

function strikeWithLightning(zombie, owner) {
  const points = [{ x: zombie.x - 42, y: Math.min(-28, zombie.y - 120) }, { x: zombie.x, y: zombie.y }];
  const struck = new Set([zombie.id]);
  const damage = owner.damage;
  damageZombie(zombie, damage, owner, { impact: false });
  let from = zombie;
  for (let jumps = thunderingRicochets(owner.thundering); jumps > 0; jumps--) {
    const target = findRicochetTarget(from, struck, Infinity);
    if (!target) break;
    struck.add(target.id);
    points.push({ x: target.x, y: target.y });
    damageZombie(target, damage, owner, { impact: false });
    from = target;
  }
  addWeaponHitEffect({ kind: "lightning", points }, 0.36);
}

function addWeaponHitEffect(effect, duration) {
  if (weaponHitEffects.length >= MAX_WEAPON_HIT_EFFECTS) weaponHitEffects.shift();
  weaponHitEffects.push({ ...effect, life: duration, duration });
}

function updateWeaponHitEffects(dt) {
  if (!weaponHitEffects.length) return;
  for (const effect of weaponHitEffects) effect.life -= dt;
  weaponHitEffects = weaponHitEffects.filter(effect => effect.life > 0);
}

function saberReach(owner) {
  return SABER_BASE_REACH + (owner.range - KATANA_STARTING_RANGE) * SABER_RANGE_UNIT;
}

function distanceToArenaEdge(owner, dx, dy, margin = 0) {
  const x = dx > 0 ? WIDTH - margin - owner.x : margin - owner.x;
  const y = dy > 0 ? HEIGHT - margin - owner.y : margin - owner.y;
  return Math.max(0, Math.min(dx ? x / dx : Infinity, dy ? y / dy : Infinity));
}

function startSaberDash(target, owner) {
  if (owner.saberDash || owner.attackCharges <= 0) return;
  const angle = Math.atan2(target.y - owner.y, target.x - owner.x);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const reach = saberReach(owner);
  const limit = Math.min(reach + SABER_EXTENSION, distanceToArenaEdge(owner, dx, dy, owner.radius));
  const candidates = [];
  for (const zombie of zombies) {
    if (!isHostileZombie(zombie)) continue;
    const x = zombie.x - owner.x;
    const y = zombie.y - owner.y;
    const forward = x * dx + y * dy;
    const side = Math.abs(y * dx - x * dy);
    if (side > zombie.radius + SABER_HALF_WIDTH || forward < -zombie.radius) continue;
    candidates.push({ id: zombie.id, start: Math.max(0, forward - zombie.radius), exit: forward + zombie.radius + owner.radius + 5 });
  }
  candidates.sort((a, b) => a.start - b.start);
  const hits = [];
  let length = Math.min(reach, limit);
  for (const contact of candidates) {
    if (contact.start > length) break;
    if (hits.length >= owner.pierce) {
      const clearance = Math.max(0, contact.start - owner.radius - 2);
      length = Math.max(hits.at(-1)?.distance ?? 0, Math.min(length, clearance));
      break;
    }
    hits.push({ id: contact.id, distance: contact.start });
    length = Math.min(limit, Math.max(length, contact.exit));
  }
  owner.attackCharges--;
  owner.rechargeTimer = 0;
  owner.knockbackX = owner.knockbackY = 0;
  owner.saberDash = { x: owner.x, y: owner.y, dx, dy, angle, length, travel: 0, hits, nextHit: 0 };
}

function updateSaberDash(owner, dt) {
  const dash = owner?.saberDash;
  if (!dash || dash.finished) return;
  if (owner.health <= 0) {
    owner.saberDash = null;
    return;
  }
  dash.travel = Math.min(dash.length, dash.travel + dt * 1180);
  owner.x = dash.x + dash.dx * dash.travel;
  owner.y = dash.y + dash.dy * dash.travel;
  while (dash.nextHit < dash.hits.length && dash.hits[dash.nextHit].distance <= dash.travel) {
    const hit = dash.hits[dash.nextHit++];
    const zombie = zombies.find(other => other.id === hit.id);
    if (!zombie || !isHostileZombie(zombie)) continue;
    hitWithBlade(zombie, owner, 3, dash.dx, dash.dy, dash.angle);
    if (owner.marking > 0 && isHostileZombie(zombie)) {
      const currentMultiplier = zombie.markTimer > 0 ? zombie.markMultiplier : 1;
      zombie.markTimer = 4;
      zombie.markMultiplier = Math.max(currentMultiplier, owner.marking);
    }
    if (owner.xFactor > 0 && !dash.crossed) {
      dash.crossed = true;
      saberCrossSlash(dash, owner);
    }
  }
  if (dash.travel >= dash.length) {
    if (dash.length > 0) saberEffects.push({ kind: "dash", x: dash.x, y: dash.y, angle: dash.angle, length: dash.length, life: 0.16, duration: 0.16 });
    dash.finished = true;
  }
}

function saberCrossSlash(dash, owner) {
  const x = dash.x + dash.dx * dash.length * 0.5;
  const y = dash.y + dash.dy * dash.length * 0.5;
  const length = 116 + (owner.xFactor - 1) * 16;
  saberEffects.push({ kind: "cross", x, y, angle: dash.angle, length, life: 0.35, duration: 0.35 });
  for (const zombie of zombies) {
    if (!isHostileZombie(zombie)) continue;
    const dx = zombie.x - x;
    const dy = zombie.y - y;
    const forward = dx * dash.dx + dy * dash.dy;
    const side = dy * dash.dx - dx * dash.dy;
    const first = (forward + side) * Math.SQRT1_2;
    const second = (forward - side) * Math.SQRT1_2;
    const radius = zombie.radius;
    if ((Math.abs(first) <= length / 2 + radius && Math.abs(second) <= 7 + radius) ||
        (Math.abs(second) <= length / 2 + radius && Math.abs(first) <= 7 + radius)) {
      damageZombie(zombie, owner.damage, owner, { source: { x, y }, weaponHit: true });
    }
  }
}

function shieldReach(owner) {
  return SHIELD_BASE_REACH + (owner.range - KATANA_STARTING_RANGE) * SHIELD_RANGE_UNIT;
}

function shieldHalfWidth(owner) {
  return SHIELD_BASE_HALF_WIDTH + owner.biggerShield * SHIELD_WIDTH_PER_PICK / 2;
}

function shieldDamageMultiplier(rank) {
  return 1 + rank * SHIELD_DAMAGE_PER_PICK;
}

function shieldBashSpeedMultiplier(rank) {
  return 1 - 0.18 * rank / (rank + 5);
}

function createShieldBash(owner, angle, delay, primary = false) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const length = Math.min(shieldReach(owner), distanceToArenaEdge(owner, dx, dy));
  const duration = Math.max(0.06, length / (owner.projectileSpeed * shieldBashSpeedMultiplier(owner.biggerShield)));
  return {
    kind: "bash", x: owner.x, y: owner.y, angle, dx, dy, length, speed: length / duration, halfWidth: shieldHalfWidth(owner),
    primary, delay, travel: 0, ownerIndex: owner === partner ? 1 : 0, hitZombieIds: new Set()
  };
}

function startShieldAttack(target, owner) {
  if (owner.shieldBashing || owner.attackCharges <= 0) return;
  const charges = owner.attackCharges;
  const angle = Math.atan2(target.y - owner.y, target.x - owner.x);
  owner.shieldAngle = angle;
  owner.shieldBashing = true;
  owner.attackCharges = 0;
  owner.rechargeTimer = 0;

  const primary = createShieldBash(owner, angle, 0, true);
  shieldAttacks.push(primary);
  if (charges > 1) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const delay = Math.min(0.048, 0.24 / (charges - 1));
    const pairs = Math.ceil((charges - 1) / 2);
    for (let index = 1; index < charges; index++) {
      const spread = side * (index % 2 ? 1 : -1) * SHIELD_BURST_SPREAD * Math.ceil(index / 2) / pairs;
      shieldAttacks.push(createShieldBash(owner, angle + spread, index * delay));
    }
  }
  if (owner.echo > 0 && Math.random() < owner.echo) {
    shieldAttacks.push(createShieldBash(owner, angle, primary.length / primary.speed + KATANA_ECHO_DELAY));
  }
  if (owner.swirling > 0 && Math.random() < owner.swirling) startKatanaSwing(owner, angle, false, true);
}

function updateShieldBash(attack, owner, previous) {
  // Sweep from the last shield position, including movement during the thrust.
  const movedX = previous > 0 ? attack.x - owner.x : 0;
  const movedY = previous > 0 ? attack.y - owner.y : 0;
  const start = (attack.head ?? previous) + movedX * attack.dx + movedY * attack.dy;
  const lateralShift = movedY * attack.dx - movedX * attack.dy;
  attack.x = owner.x;
  attack.y = owner.y;
  attack.head = Math.min(attack.travel, distanceToArenaEdge(owner, attack.dx, attack.dy));
  const near = Math.min(start, attack.head);
  const far = Math.max(start, attack.head);
  const left = Math.min(0, lateralShift) - attack.halfWidth;
  const right = Math.max(0, lateralShift) + attack.halfWidth;
  for (const zombie of zombies) {
    if (!isHostileZombie(zombie) || attack.hitZombieIds.has(zombie.id)) continue;
    const dx = zombie.x - attack.x;
    const dy = zombie.y - attack.y;
    const along = dx * attack.dx + dy * attack.dy;
    const side = dx * -attack.dy + dy * attack.dx;
    const gapX = Math.max(near - along, along - far, 0);
    const gapY = Math.max(left - side, side - right, 0);
    if (gapX * gapX + gapY * gapY > zombie.radius ** 2) continue;
    attack.hitZombieIds.add(zombie.id);
    hitWithBlade(zombie, owner, SHIELD_BOSS_DAMAGE_MULTIPLIER, attack.dx, attack.dy, attack.angle,
      shieldDamageMultiplier(owner.biggerShield));
    addWeaponHitEffect({ kind: "shieldImpact", x: zombie.x, y: zombie.y, angle: attack.angle }, 0.24);
  }
  if (attack.travel < attack.length) return;
  if (attack.primary) attack.retractTime = SHIELD_RETRACT_TIME;
  const tip = offsetTarget(attack, attack.angle, attack.head);
  if (owner.shockwave > 0 && Math.random() < owner.shockwave) {
    addWeaponHitEffect({ kind: "shieldImpact", ...tip, angle: attack.angle, charged: true }, 0.3);
    shieldAttacks.push({ ...tip, kind: "shockwave", angle: attack.angle, dx: attack.dx, dy: attack.dy,
      speed: SHIELD_SHOCKWAVE_SPEED, length: SHIELD_SHOCKWAVE_RANGE, travel: 0, delay: 0, ownerIndex: attack.ownerIndex,
      damage: owner.damage * SHIELD_SHOCKWAVE_DAMAGE, hitZombieIds: new Set() });
  } else {
    addWeaponHitEffect({ kind: "shieldImpact", ...tip, angle: attack.angle }, 0.2);
  }
}

function updateShieldShockwave(wave, owner, previous) {
  const sin = Math.sin(SHIELD_SHOCKWAVE_ANGLE);
  const cos = Math.cos(SHIELD_SHOCKWAVE_ANGLE);
  for (const zombie of zombies) {
    if (!isHostileZombie(zombie) || wave.hitZombieIds.has(zombie.id)) continue;
    const dx = zombie.x - wave.x;
    const dy = zombie.y - wave.y;
    const distance = Math.hypot(dx, dy);
    if (distance + zombie.radius < previous || distance - zombie.radius > wave.travel) continue;
    const along = dx * wave.dx + dy * wave.dy;
    const side = Math.abs(dx * -wave.dy + dy * wave.dx);
    if (along * sin - side * cos < -zombie.radius) continue;
    wave.hitZombieIds.add(zombie.id);
    const bossMultiplier = zombie.type === "boss" ? SHIELD_BOSS_DAMAGE_MULTIPLIER : 1;
    damageZombie(zombie, wave.damage * bossMultiplier, owner, { source: wave });
    if (isHostileZombie(zombie)) {
      const overlap = dx === 0 && dy === 0;
      knockBackZombie(zombie, owner.knockback, overlap ? wave.dx : dx, overlap ? wave.dy : dy);
    }
  }
}

function updateShieldAttacks(dt) {
  if (!shieldAttacks.length) return;
  const active = shieldAttacks;
  shieldAttacks = [];
  for (const attack of active) {
    const owner = attack.ownerIndex === 1 ? partner : player;
    if (!owner || (attack.kind === "bash" && owner.health <= 0)) {
      if (owner && attack.primary) owner.shieldBashing = false;
      continue;
    }
    if (attack.retractTime > 0) {
      attack.retractTime -= dt;
      if (attack.retractTime > 0) shieldAttacks.push(attack);
      else owner.shieldBashing = false;
      continue;
    }
    const waiting = Math.min(attack.delay, dt);
    attack.delay -= waiting;
    const travelTime = dt - waiting;
    if (travelTime > 0) {
      const previous = attack.travel;
      attack.travel = Math.min(attack.length, previous + attack.speed * travelTime);
      if (attack.kind === "bash") updateShieldBash(attack, owner, previous);
      else updateShieldShockwave(attack, owner, previous);
    }
    if (attack.travel < attack.length || attack.retractTime > 0) shieldAttacks.push(attack);
  }
}

function bombRadius(owner) {
  return BOMB_BASE_RADIUS + owner.explosionRange * BOMB_RANGE_UNIT;
}

function bombDamageMultiplier(rank) {
  return 1 + rank * BIGGER_BOMBS_DAMAGE_PER_PICK;
}

function bombThrowSpeedMultiplier(rank) {
  return 1 - 0.25 * rank / (rank + 10);
}

function bombDestination(owner, aim) {
  const strength = Math.min(1, Math.hypot(aim.x, aim.y));
  if (!strength) return { x: owner.x, y: owner.y };
  const angle = Math.atan2(aim.y, aim.x);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const length = distanceToArenaEdge(owner, dx, dy, 0) * strength;
  return { x: owner.x + dx * length, y: owner.y + dy * length };
}

function bombArcHeight(distance, bounces) {
  return clamp(distance * 0.2, bounces > 0 ? BOMB_JUMP_MIN_ARC_HEIGHT : 0, 202);
}

class BombProjectile {
  constructor(x, y, target, owner, kind = "main", angle = Math.atan2(target.y - y, target.x - x), delay = 0) {
    this.x = x;
    this.y = y;
    this.ownerIndex = owner === partner ? 1 : 0;
    this.kind = kind;
    this.angle = angle;
    this.delay = delay;
    this.biggerBombs = owner.biggerBombs;
    this.bounces = kind === "split" ? 0 : owner.jump;
    this.radius = bombRadius(owner) * ({ main: 1, split: 0.62, small: 0.42 })[kind];
    this.damage = owner.damage * bombDamageMultiplier(this.biggerBombs) * ({ main: 1, split: 0.7, small: 0.45 })[kind];
    this.startHop(target, owner);
  }

  startHop(target, owner, bounce = false) {
    this.startX = this.x;
    this.startY = this.y;
    this.targetX = clamp(target.x, 0, WIDTH);
    this.targetY = clamp(target.y, 0, HEIGHT);
    const distance = Math.hypot(this.targetX - this.x, this.targetY - this.y);
    this.elapsed = 0;
    const speed = owner.projectileSpeed * bombThrowSpeedMultiplier(this.biggerBombs ?? 0);
    this.duration = Math.max(bounce ? BOMB_BOUNCE_MIN_DURATION : 0.055, distance / speed);
    this.height = bounce
      ? Math.min(BOMB_MAX_BOUNCE_HEIGHT, (this.height || BOMB_JUMP_MIN_ARC_HEIGHT) * BOMB_BOUNCE_HEIGHT_SCALE)
      : bombArcHeight(distance, this.bounces);
  }

  update(dt) {
    const owner = this.ownerIndex === 1 && partner ? partner : player;
    if (this.delay > 0) {
      const waiting = Math.min(dt, this.delay);
      this.delay -= waiting;
      dt -= waiting;
      if (dt === 0) return true;
    }
    this.elapsed += dt;
    const progress = Math.min(1, this.elapsed / this.duration);
    this.x = this.startX + (this.targetX - this.startX) * progress;
    this.y = this.startY + (this.targetY - this.startY) * progress;
    if (progress < 1) return true;
    explode(this, this.radius, this.damage, { owner, bomb: this.kind });
    if (this.kind === "main" && owner.fragments > 0) releaseBombFragments(this, owner);
    if (this.bounces > 0) {
      this.bounces--;
      if (this.kind === "main" && owner.splitting > 0) {
        for (const side of [-1, 1]) {
          const angle = this.angle + side * Math.PI / 2;
          bombs.push(new BombProjectile(this.x, this.y, offsetTarget(this, angle, 86), owner, "split", angle));
        }
      }
      const length = this.kind === "main" ? 74 : 35;
      this.startHop(offsetTarget(this, this.angle, length), owner, true);
      return true;
    }
    return false;
  }
}

function offsetTarget(source, angle, distance) {
  return { x: source.x + Math.cos(angle) * distance, y: source.y + Math.sin(angle) * distance };
}

function spawnChainBombs(zombie, owner) {
  for (let i = 0; i < 8; i++) {
    const angle = i * FULL_CIRCLE / 8;
    bombs.push(new BombProjectile(zombie.x, zombie.y, offsetTarget(zombie, angle, 94), owner, "small", angle));
  }
}

function releaseBombFragments(bomb, owner) {
  const clusters = owner.clusters > 0;
  const distance = bomb.radius * (clusters ? BOMB_CLUSTER_TRAVEL_SCALE : 2);
  for (let i = 0; i < owner.fragments; i++) {
    const angle = bomb.angle + i * FULL_CIRCLE / owner.fragments;
    const target = offsetTarget(bomb, angle, distance);
    if (clusters) {
      bombs.push(new BombProjectile(bomb.x, bomb.y, target, owner, "small", angle));
    } else {
      const fragment = new ThrowingStar(bomb.x, bomb.y, target.x, target.y, 0, 0, 0, owner);
      fragment.kind = "fragment";
      fragment.radius = 4;
      fragment.damage *= 0.5;
      fragment.canTriggerChain = false;
      fragment.remainingDistance = distance;
      stars.push(fragment);
    }
  }
}

function throwBomb(target, owner) {
  const charges = owner.attackCharges;
  owner.attackCharges = 0;
  owner.rechargeTimer = 0;
  for (let i = 0; i < charges; i++) bombs.push(new BombProjectile(owner.x, owner.y, target, owner, "main", undefined, i * BOMB_BURST_LAUNCH_DELAY));
}

function updateWeaponAttacks(dt) {
  for (const effect of saberEffects) effect.life -= dt;
  saberEffects = saberEffects.filter(effect => effect.life > 0);
  updateSaberDash(player, dt);
  updateSaberDash(partner, dt);
  updateShieldAttacks(dt);
  // Keep the new bombs produced by bounces or detonations for the next frame.
  const active = bombs;
  bombs = [];
  for (const bomb of active) {
    if (bomb.update(dt)) bombs.push(bomb);
  }
}

function barrierRadius(points) {
  const picks = points / BARRIER_PICK_VALUE;
  return BARRIER_BASE_RADIUS + Math.max(0, picks - 1) * BARRIER_RADIUS_PER_PICK;
}

function updateBarrierHits(zombie, owners, dt) {
  for (const [slot, owner] of owners.entries()) {
    if (!isHostileZombie(zombie)) break;
    if (!owner || owner.health <= 0 ||
        Math.hypot(zombie.x - owner.x, zombie.y - owner.y) > barrierRadius(owner.barrier) + zombie.radius) {
      if (zombie.barrierHitTimers) zombie.barrierHitTimers[slot] = null;
      continue;
    }

    const timers = zombie.barrierHitTimers ??= [null, null];
    if (timers[slot] === null) {
      timers[slot] = BARRIER_TICK_INTERVAL;
      damageZombie(zombie, owner.damage, owner);
      continue;
    }
    timers[slot] -= dt;
    while (timers[slot] <= 1e-8 && isHostileZombie(zombie)) {
      timers[slot] += BARRIER_TICK_INTERVAL;
      damageZombie(zombie, owner.damage * BARRIER_TICK_DAMAGE_SCALE, owner);
    }
  }
  if (zombie.barrierHitTimers?.every(seconds => seconds === null)) delete zombie.barrierHitTimers;
}

function weaponPauseStats(fighter) {
  const percent = value => `${formatNumber(value * 100)}%`;
  switch (fighter.weapon) {
    case "katana": return [
      ["Swing speed", `${formatNumber(fighter.swingSpeed)}×`, "swingSpeed"],
      ["Range", formatNumber(fighter.range), "range"],
      ["Echo chance", percent(fighter.echo), "echo"],
      ["Stun duration", `${formatNumber(fighter.stunning)}s`, "stunning"],
      ["Swirling chance", percent(fighter.swirling), "swirling"],
      ["Rampage duration", `${fighter.rampage}s`, "rampage"]
    ];
    case "bow": return [
      ["Arrow width", percent(bowArrowWidthScale(fighter)), "biggerArrows"],
      ["Multishot per side", fighter.multishot * 4, "multishot"],
      ["Supercharge damage", fighter.supercharge ? `${formatNumber(fighter.supercharge)}×` : "Locked", "supercharge"],
      ["Split arrows", fighter.split, "split"]
    ];
    case "saber": return [
      ["Range", formatNumber(fighter.range), "range"],
      ["Stun duration", `${formatNumber(fighter.stunning)}s`, "stunning"],
      ["Marking damage", fighter.marking ? `${formatNumber(fighter.marking)}×` : "Locked", "marking"],
      ["X-factor rank", fighter.xFactor, "xFactor"],
      ["Rampage duration", `${fighter.rampage}s`, "rampage"]
    ];
    case "bomb": return [
      ["Explosion radius", `${bombRadius(fighter)} px`, "explosionRange"],
      ["Bomb damage bonus", percent(fighter.biggerBombs * BIGGER_BOMBS_DAMAGE_PER_PICK), "biggerBombs"],
      ["Ground bounces", fighter.jump, "jump"],
      ["Fragments", fighter.fragments, "fragments"],
      ["Clusters", fighter.clusters ? "Unlocked" : "Locked"],
      ["Splitting", fighter.splitting ? "Unlocked" : "Locked"]
    ];
    case "shield": return [
      ["Bash reach", `${shieldReach(fighter)} px`, "range"],
      ["Bash width", `${shieldHalfWidth(fighter) * 2} px`, "biggerShield"],
      ["Echo chance", percent(fighter.echo), "echo"],
      ["Stun duration", `${formatNumber(fighter.stunning)}s`, "stunning"],
      ["Swirling chance", percent(fighter.swirling), "swirling"],
      ["Shockwave chance", percent(fighter.shockwave), "shockwave"],
      ["Rampage duration", `${fighter.rampage}s`, "rampage"]
    ];
    default: return [];
  }
}

function drawSpecialWeaponArtwork(weapon) {
  ctx.save();
  ctx.scale(0.94, 0.94);
  if (weapon === "bow") {
    ctx.rotate(-0.45);
    ctx.lineCap = "round";
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#573923";
    ctx.beginPath();
    ctx.moveTo(-44, -81);
    ctx.bezierCurveTo(37, -67, 55, 62, -44, 81);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#dca871";
    ctx.stroke();
    ctx.strokeStyle = "#fff4d9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-44, -81);
    ctx.lineTo(-67, 0);
    ctx.lineTo(-44, 81);
    ctx.moveTo(-69, 0);
    ctx.lineTo(85, 0);
    ctx.stroke();
    ctx.fillStyle = "#b9e8a4";
    ctx.beginPath();
    ctx.moveTo(98, 0);
    ctx.lineTo(72, -10);
    ctx.lineTo(72, 10);
    ctx.fill();
    ctx.fillStyle = "#7aac65";
    ctx.fillRect(22, -13, 17, 26);
  } else if (weapon === "saber") {
    ctx.rotate(-0.54);
    ctx.fillStyle = "#17232e";
    ctx.fillRect(-89, -8, 41, 16);
    ctx.fillStyle = "#639bb2";
    for (let x = -84; x < -50; x += 8) ctx.fillRect(x, -7, 3, 14);
    ctx.fillStyle = "#d8aa62";
    ctx.fillRect(-50, -20, 7, 40);
    ctx.fillStyle = "#77a7ca";
    ctx.beginPath();
    ctx.moveTo(-43, -9);
    ctx.lineTo(109, -9);
    ctx.lineTo(86, 10);
    ctx.lineTo(-43, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#e7faff";
    ctx.beginPath();
    ctx.moveTo(-43, 1);
    ctx.lineTo(98, 0);
    ctx.lineTo(86, 10);
    ctx.lineTo(-43, 10);
    ctx.fill();
  } else if (weapon === "shield") {
    drawShieldPlate(0, 0, -0.22, 2.45);
  } else {
    ctx.scale(4.4, 4.4);
    drawBombBody(0, 3, 14, -0.3);
  }
  ctx.restore();
}

function drawWeaponProjectile(projectile) {
  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
  ctx.fillStyle = projectile.kind === "arrow" ? "#e5dcad" : "#ffd88c";
  ctx.beginPath();
  if (projectile.kind === "arrow") {
    ctx.scale(1, projectile.widthScale ?? 1);
    ctx.fillRect(-18, -1.5, 23, 3);
    ctx.moveTo(9, 0);
    ctx.lineTo(0, -4);
    ctx.lineTo(0, 4);
    ctx.fill();
    ctx.fillStyle = "#8ccb92";
    ctx.fillRect(-16, -3.5, 6, 7);
  } else {
    ctx.moveTo(6, 0);
    ctx.lineTo(-3, -3);
    ctx.lineTo(-9, 1);
    ctx.lineTo(-2, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawBombBody(x, y, size, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const shell = ctx.createRadialGradient(-size * 0.35, -size * 0.45, 0, 0, 0, size);
  shell.addColorStop(0, "#745748");
  shell.addColorStop(0.7, "#30262b");
  shell.addColorStop(1, "#100d13");
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, FULL_CIRCLE);
  ctx.fill();
  ctx.strokeStyle = "#cf9c64";
  ctx.lineWidth = Math.max(1, size * 0.09);
  ctx.stroke();
  ctx.fillStyle = "#946342";
  ctx.fillRect(-size * 0.23, -size * 1.15, size * 0.46, size * 0.32);
  ctx.strokeStyle = "#ffb369";
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.1);
  ctx.quadraticCurveTo(0, -size * 1.6, size * 0.54, -size * 1.48);
  ctx.stroke();
  ctx.fillStyle = "#fff0a8";
  ctx.beginPath();
  ctx.arc(size * 0.56, -size * 1.48, size * 0.18, 0, FULL_CIRCLE);
  ctx.fill();
  ctx.restore();
}

function drawFlyingBombs() {
  for (const bomb of bombs) {
    if (bomb.delay > 0) continue;
    const progress = clamp(bomb.elapsed / bomb.duration, 0, 1);
    const altitude = 4 * progress * (1 - progress) * bomb.height;
    const rank = bomb.biggerBombs ?? 0;
    const size = { main: 13, split: 10, small: 6 }[bomb.kind] * (1 + rank / (rank + 8));
    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(bomb.x, bomb.y, size * (1 + altitude / 230), size * 0.48, 0, 0, FULL_CIRCLE);
    ctx.fill();
    drawBombBody(bomb.x + Math.sin(bomb.angle) * altitude * 0.32, bomb.y - altitude, size, bomb.angle + progress * 5);
  }
}

function drawBombAim(owner, target) {
  const x = clamp(target.x, 0, WIDTH);
  const y = clamp(target.y, 0, HEIGHT);
  const angle = Math.atan2(y - owner.y, x - owner.x);
  const height = bombArcHeight(Math.hypot(x - owner.x, y - owner.y), owner.jump);
  ctx.save();
  ctx.fillStyle = `${AIM_RETICLE.fill}38`;
  ctx.strokeStyle = `${AIM_RETICLE.stroke}ad`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, bombRadius(owner), 0, FULL_CIRCLE);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([6, 7]);
  ctx.beginPath();
  ctx.moveTo(owner.x, owner.y);
  ctx.quadraticCurveTo((owner.x + x) / 2 + Math.sin(angle) * height * 0.64, (owner.y + y) / 2 - height * 2, x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeRect(x - 4, y - 4, 8, 8);
  ctx.restore();
}

function drawBombBlast(effect, progress, fade) {
  const { radius, elements } = effect;
  ctx.save();
  const spread = radius * (0.32 + progress * 0.8);
  const flash = Math.max(0, 1 - progress * 3);
  if (flash > 0) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, spread * 1.65);
    glow.addColorStop(0, "#fffde6");
    glow.addColorStop(0.35, "#ffbd60bb");
    glow.addColorStop(1, "#ff5b1700");
    ctx.fillStyle = glow;
    ctx.globalAlpha = flash * 0.85;
    ctx.fillRect(-spread * 1.65, -spread * 1.65, spread * 3.3, spread * 3.3);
  }
  ctx.globalAlpha = fade * 0.75;
  ctx.strokeStyle = "#ffac52";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.56 + progress * 0.67), 0, FULL_CIRCLE);
  ctx.stroke();
  ctx.lineWidth = 3.5 * fade + 0.5;
  ctx.strokeStyle = "#ffdd94";
  ctx.beginPath();
  const pressureRadius = radius * (0.24 + 0.93 * (1 - fade ** 3));
  for (let i = 0; i < 5; i++) {
    const angle = FULL_CIRCLE * i / 5 + progress * 0.35;
    ctx.moveTo(Math.cos(angle) * pressureRadius, Math.sin(angle) * pressureRadius);
    ctx.arc(0, 0, pressureRadius, angle, angle + 0.35 + (i % 3) * 0.12);
  }
  ctx.stroke();
  if (elements.ice || elements.poison) {
    for (let i = 0; i < 9; i++) {
      const angle = i * FULL_CIRCLE / 9;
      ctx.save();
      ctx.rotate(angle);
      if (elements.poison) {
        ctx.fillStyle = i % 2 ? "#79e44e55" : "#b8fa6c64";
        ctx.beginPath();
        ctx.ellipse(spread * 0.77, 12 * Math.sin(i), radius * (0.14 + progress * 0.18), radius * 0.15, angle, 0, FULL_CIRCLE);
        ctx.fill();
      }
      if (elements.ice) {
        ctx.fillStyle = i % 2 ? "#60cefa" : "#c4f7ff";
        ctx.beginPath();
        ctx.moveTo(spread * 0.62, -7);
        ctx.lineTo(spread * 1.15, -3);
        ctx.lineTo(spread * 0.76, 8);
        ctx.lineTo(spread * 0.59, 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  if (elements.fire) {
    const lift = -progress * radius;
    const plume = ctx.createRadialGradient(0, lift, 1, 0, lift, radius * 0.45);
    plume.addColorStop(0, "#fff4a8");
    plume.addColorStop(0.37, "#ff9f3b");
    plume.addColorStop(1, "#fa301000");
    ctx.fillStyle = plume;
    ctx.fillRect(-radius * 0.48, lift - radius * 0.48, radius * 0.96, radius * 0.96);
  }
  if (elements.weakness) {
    const skullSize = Math.min(42, radius * (0.23 + progress * 0.17));
    ctx.translate(0, -radius * (0.3 + progress));
    ctx.scale(skullSize, skullSize);
    ctx.fillStyle = "#c076ef";
    ctx.beginPath();
    ctx.ellipse(0, -0.16, 0.76, 0.63, 0, 0, FULL_CIRCLE);
    ctx.fill();
    ctx.fillRect(-0.39, 0.16, 0.78, 0.52);
    ctx.fillStyle = "#3e174c";
    for (const x of [-0.28, 0.28]) {
      ctx.beginPath();
      ctx.ellipse(x, -0.09, 0.17, 0.21, 0, 0, FULL_CIRCLE);
      ctx.fill();
      ctx.fillRect(x * 0.69, 0.43, 0.075, 0.25);
    }
  }
  ctx.restore();
}

function drawBladeStreak(x, y, angle, length, width, opacity) {
  if (length <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha *= opacity;
  const streak = ctx.createLinearGradient(0, 0, length, 0);
  streak.addColorStop(0, "#5ab8fb00");
  streak.addColorStop(0.55, "#70cfffbb");
  streak.addColorStop(0.88, "#e5faff");
  streak.addColorStop(1, "#ffffff");
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.72, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.37, width * 0.55, 0, 0);
  ctx.fill();
  ctx.strokeStyle = "#dff9ff";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(length * 0.3, -width * 0.18);
  ctx.lineTo(length, 0);
  ctx.stroke();
  ctx.restore();
}

function drawSaberEffects() {
  for (const effect of saberEffects) {
    const fade = effect.life / effect.duration;
    if (effect.kind === "dash") {
      drawBladeStreak(effect.x, effect.y, effect.angle, effect.length, 20 * fade, fade * 0.6);
      continue;
    }
    for (const side of [-1, 1]) {
      const angle = effect.angle + side * Math.PI / 4;
      const start = offsetTarget(effect, angle + Math.PI, effect.length / 2);
      drawBladeStreak(start.x, start.y, angle, effect.length, 22 * fade, fade);
    }
  }
}

function traceLightningBolt(from, to, fork) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (!distance) return;
  const acrossX = -dy / distance;
  const acrossY = dx / distance;
  const steps = clamp(Math.ceil(distance / 28), 2, 14);
  const jaggedness = Math.min(24, distance * 0.19);
  let branch = null;
  ctx.moveTo(from.x, from.y);
  for (let step = 1; step < steps; step++) {
    const progress = step / steps;
    const offset = Math.sin(step * 12.97 + to.x * 0.053) * jaggedness * Math.sin(Math.PI * progress);
    const x = from.x + dx * progress + acrossX * offset;
    const y = from.y + dy * progress + acrossY * offset;
    ctx.lineTo(x, y);
    if (fork && step === Math.floor(steps / 2)) branch = { x, y };
  }
  ctx.lineTo(to.x, to.y);
  if (branch) {
    ctx.moveTo(branch.x, branch.y);
    ctx.lineTo(branch.x + acrossX * 28 + dx * 0.09, branch.y + acrossY * 28 + dy * 0.09);
    ctx.lineTo(branch.x + acrossX * 47 + dx * 0.24, branch.y + acrossY * 47 + dy * 0.24);
  }
}

function drawThundering(points, progress) {
  const segments = points.length - 1;
  const visible = Math.min(segments, 1 + Math.floor(segments * progress * 4));
  const fade = (1 - progress) ** 1.5;
  ctx.save();
  ctx.globalAlpha *= fade;
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let index = 1; index <= visible; index++) traceLightningBolt(points[index - 1], points[index], index === 1);
  ctx.shadowColor = "#659bff";
  ctx.shadowBlur = 20;
  ctx.strokeStyle = "#6e9cffc0";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = "#e9f8ff";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#d6ecff";
  for (let index = 1; index <= visible; index++) {
    ctx.beginPath();
    ctx.arc(points[index].x, points[index].y, index === 1 ? 5 : 3.2, 0, FULL_CIRCLE);
    ctx.fill();
  }
  ctx.restore();
}

function drawRadiance(effect, progress) {
  const fade = (1 - progress) ** 1.35;
  const radius = 19 + 155 * (1 - (1 - progress) ** 2.8);
  ctx.save();
  ctx.translate(effect.x, effect.y);
  ctx.globalAlpha *= fade;
  ctx.globalCompositeOperation = "lighter";

  const bloomRadius = radius + 24;
  const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, bloomRadius);
  bloom.addColorStop(0, "#fff3adad");
  bloom.addColorStop(0.38, "#ffd34b38");
  bloom.addColorStop(0.67, "#ffbd241f");
  bloom.addColorStop(0.86, "#ffc73572");
  bloom.addColorStop(1, "#ffaf1a00");
  ctx.fillStyle = bloom;
  ctx.fillRect(-bloomRadius, -bloomRadius, bloomRadius * 2, bloomRadius * 2);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, FULL_CIRCLE);
  ctx.shadowColor = "#ffc33d";
  ctx.shadowBlur = 19;
  ctx.lineWidth = 5 + 6 * fade;
  ctx.strokeStyle = "#ffc9439c";
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#fff6c1";
  ctx.stroke();

  ctx.rotate(progress * 0.48);
  ctx.setLineDash([12, 9, 3, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.76, 0, FULL_CIRCLE);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffdb68b8";
  ctx.stroke();
  ctx.setLineDash([]);

  if (settings.particles) {
    ctx.beginPath();
    for (let index = 0; index < 16; index++) {
      const angle = FULL_CIRCLE * index / 16;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const reach = radius * (0.72 + (index % 4) * 0.11);
      const x = dx * reach;
      const y = dy * reach;
      const length = (5 + (index % 3) * 3) * (0.4 + fade);
      const width = 1 + 1.8 * fade;
      ctx.moveTo(x + dx * length, y + dy * length);
      ctx.lineTo(x - dy * width, y + dx * width);
      ctx.lineTo(x - dx * length * 0.65, y - dy * length * 0.65);
      ctx.lineTo(x + dy * width, y - dx * width);
      ctx.closePath();
    }
    ctx.fillStyle = "#fff1a7";
    ctx.fill();
  }
  ctx.restore();
}

function drawWeaponHitEffects() {
  for (const effect of weaponHitEffects) {
    const progress = 1 - effect.life / effect.duration;
    if (effect.kind === "lightning") drawThundering(effect.points, progress);
    else if (effect.kind === "radiance") drawRadiance(effect, progress);
    else drawShieldImpact(effect, progress);
  }
}

function drawShieldPlate(x, y, angle, scale = 1, energy = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const steel = ctx.createLinearGradient(-19, -32, 24, 28);
  steel.addColorStop(0, "#e2eef2");
  steel.addColorStop(0.33, "#7d9eae");
  steel.addColorStop(0.56, "#345565");
  steel.addColorStop(1, "#20333f");
  ctx.beginPath();
  ctx.moveTo(-17, -25);
  ctx.lineTo(7, -34);
  ctx.quadraticCurveTo(25, -25, 27, -10);
  ctx.lineTo(28, 7);
  ctx.quadraticCurveTo(23, 24, 5, 35);
  ctx.lineTo(-17, 26);
  ctx.quadraticCurveTo(-25, 0, -17, -25);
  ctx.closePath();
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#172530";
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#c2e0e6";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-9, -17);
  ctx.lineTo(6, -23);
  ctx.lineTo(19, -11);
  ctx.lineTo(20, 7);
  ctx.lineTo(5, 24);
  ctx.lineTo(-9, 17);
  ctx.closePath();
  ctx.fillStyle = "#1c3441c9";
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#a4c7cc";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(6, -11);
  ctx.lineTo(16, 0);
  ctx.lineTo(6, 11);
  ctx.closePath();
  ctx.fillStyle = "#d6a467";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -7);
  ctx.lineTo(12, 0);
  ctx.lineTo(6, 7);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#fff0c1";
  ctx.stroke();
  ctx.fillStyle = "#e2d4b8";
  for (const [rivetX, rivetY] of [[-13, -22], [8, -27], [20, -14], [20, 14], [7, 27], [-13, 22]]) {
    ctx.beginPath();
    ctx.arc(rivetX, rivetY, 1.6, 0, FULL_CIRCLE);
    ctx.fill();
  }
  if (energy > 0) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha *= energy;
    ctx.shadowColor = "#69bfff";
    ctx.shadowBlur = reducedMotion.matches ? 0 : 14;
    ctx.strokeStyle = "#d2f7ff";
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.moveTo(6, -33);
    ctx.quadraticCurveTo(32, -20, 28, 1);
    ctx.quadraticCurveTo(29, 22, 6, 34);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(6, -9);
    ctx.lineTo(14, 0);
    ctx.lineTo(6, 9);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeldShield(owner, bash) {
  ctx.save();
  ctx.translate(owner.x, owner.y);
  ctx.rotate(bash?.angle ?? owner.shieldAngle);
  if (owner.health <= 0) ctx.globalAlpha *= 0.42;
  const guard = owner.radius + 2;
  const head = bash?.head ?? bash?.travel ?? 0;
  const returning = (bash?.retractTime ?? SHIELD_RETRACT_TIME) / SHIELD_RETRACT_TIME;
  const grip = guard + Math.max(0, head - guard) * returning;
  const elbow = guard - 9 + (grip - guard) * 0.45;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#22252b";
  ctx.lineWidth = 10;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(13, side * 15);
    ctx.quadraticCurveTo(elbow, side * 23, grip, side * 17);
    ctx.stroke();
  }
  ctx.fillStyle = "#c79668";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(grip - 5, side * 18, 5, 0, FULL_CIRCLE);
    ctx.fill();
  }
  const rank = owner.biggerShield;
  drawShieldPlate(grip, 0, bash ? 0 : -0.12, 0.8 + 0.35 * rank / (rank + 5), Math.min(1, head / 55) * returning);
  ctx.restore();
}

function drawShieldAim(owner, angle) {
  const length = Math.min(shieldReach(owner), distanceToArenaEdge(owner, Math.cos(angle), Math.sin(angle)));
  const start = Math.min(owner.radius + 7, length);
  const width = shieldHalfWidth(owner);
  ctx.save();
  ctx.translate(owner.x, owner.y);
  ctx.rotate(angle);
  const tint = ctx.createLinearGradient(start, 0, length, 0);
  tint.addColorStop(0, `${AIM_RETICLE.fill}06`);
  tint.addColorStop(1, `${AIM_RETICLE.fill}38`);
  ctx.fillStyle = tint;
  ctx.fillRect(start, -width, length - start, width * 2);
  ctx.strokeStyle = `${AIM_RETICLE.stroke}60`;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(start, side * width);
    ctx.lineTo(length, side * width);
  }
  ctx.stroke();
  ctx.strokeStyle = `${AIM_RETICLE.stroke}e0`;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(Math.max(start, length - 13), side * width);
    ctx.lineTo(length, side * width);
    ctx.lineTo(length, side * (width - 10));
  }
  ctx.moveTo(length - 4, -7);
  ctx.lineTo(length + 4, 0);
  ctx.lineTo(length - 4, 7);
  ctx.stroke();
  ctx.restore();
}

function drawShieldBash(attack) {
  const head = attack.head ?? attack.travel;
  if (head <= 0) return;
  const tail = Math.max(0, head - 115);
  const shoulder = (tail + head) / 2;
  const span = attack.halfWidth;
  const crown = Math.min(24, span * 0.65);
  ctx.save();
  ctx.translate(attack.x, attack.y);
  ctx.rotate(attack.angle);
  ctx.globalCompositeOperation = "lighter";
  const wake = ctx.createLinearGradient(tail, 0, head, 0);
  wake.addColorStop(0, "#8261e300");
  wake.addColorStop(0.48, "#696bfa45");
  wake.addColorStop(0.8, "#25a6ff90");
  wake.addColorStop(1, "#b0f6ffbb");
  ctx.fillStyle = wake;
  ctx.beginPath();
  ctx.moveTo(tail, -span * 0.2);
  ctx.quadraticCurveTo(shoulder, -span * 0.46, head - crown * 0.48, -span * 1.04);
  ctx.quadraticCurveTo(head + crown * 1.9, 0, head - crown * 0.48, span * 1.04);
  ctx.quadraticCurveTo(shoulder, span * 0.46, tail, span * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#59baff80";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(head - crown * 0.65, -span);
  ctx.quadraticCurveTo(head + crown * 1.85, 0, head - crown * 0.65, span);
  ctx.stroke();
  ctx.strokeStyle = "#f1ffff";
  ctx.lineWidth = 2.7;
  ctx.stroke();

  const streak = ctx.createLinearGradient(tail, 0, head, 0);
  streak.addColorStop(0, "#9181ff00");
  streak.addColorStop(0.65, "#849aff8a");
  streak.addColorStop(1, "#d8fbffe8");
  ctx.strokeStyle = streak;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(tail, side * span * 0.6);
    ctx.quadraticCurveTo(shoulder, side * span * 0.65, head - 13, side * span * 0.96);
    ctx.moveTo(shoulder, side * span * 0.28);
    ctx.lineTo(head + 5, side * span * 0.56);
  }
  ctx.stroke();

  if (settings.particles && !reducedMotion.matches) {
    ctx.strokeStyle = "#c4f7ffc9";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const progress = (head * 0.017 + i * 0.29) % 1;
      const x = head - progress * (head - tail);
      const y = (i % 2 ? 1 : -1) * span * (0.39 + progress * 0.74);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4 - 15 * progress, y * 0.92);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawShieldShockwave(wave) {
  const radius = wave.travel;
  if (radius <= 0) return;
  const inside = Math.max(0, radius - 34);
  const angle = SHIELD_SHOCKWAVE_ANGLE;
  const fade = clamp(Math.min(radius / 21, (wave.length - radius) / 40), 0, 1);
  ctx.save();
  ctx.translate(wave.x, wave.y);
  ctx.rotate(wave.angle);
  ctx.globalAlpha *= fade;
  ctx.globalCompositeOperation = "lighter";
  const light = ctx.createRadialGradient(0, 0, inside, 0, 0, radius);
  light.addColorStop(0, "#8666ff00");
  light.addColorStop(0.44, "#6265ff65");
  light.addColorStop(0.8, "#22b1ffbb");
  light.addColorStop(1, "#c4faff");
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -angle, angle);
  ctx.quadraticCurveTo(inside + 9, radius * 0.34, inside * Math.cos(angle * 0.8), inside * Math.sin(angle * 0.8));
  ctx.arc(0, 0, inside, angle * 0.8, -angle * 0.8, true);
  ctx.quadraticCurveTo(inside + 9, -radius * 0.34, radius * Math.cos(angle), -radius * Math.sin(angle));
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius, -angle, angle);
  ctx.strokeStyle = "#37a9ff94";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.shadowColor = "#55d8ff";
  ctx.shadowBlur = reducedMotion.matches ? 0 : 21;
  ctx.strokeStyle = "#eeffff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowBlur = 0;

  for (const [offset, span, color] of [[12, 0.78, "#83e3ffb0"], [29, 0.56, "#9b95ff86"]]) {
    if (radius <= offset) continue;
    ctx.beginPath();
    ctx.arc(0, 0, radius - offset, -angle * span, angle * span);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (settings.particles && !reducedMotion.matches) {
    ctx.strokeStyle = "#c9efffce";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ray = angle * (i / 7.5 - 1);
      const lag = (i * 13 + radius * 0.48) % 31;
      const outer = Math.max(0, radius + 8 - lag);
      const inner = Math.max(0, outer - 5 - (i % 4) * 4);
      ctx.moveTo(Math.cos(ray) * inner, Math.sin(ray) * inner);
      ctx.lineTo(Math.cos(ray) * outer, Math.sin(ray) * outer);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawShieldImpact(effect, progress) {
  ctx.save();
  ctx.translate(effect.x, effect.y);
  ctx.rotate(effect.angle);
  ctx.globalAlpha *= (1 - progress) ** 1.8;
  ctx.globalCompositeOperation = "lighter";
  const scale = effect.charged ? 1.65 : 1;
  const stretch = (12 + progress * 43) * scale;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, stretch * 1.12);
  glow.addColorStop(0, "#e1ffffbc");
  glow.addColorStop(0.35, "#4bd6ff72");
  glow.addColorStop(1, "#688cff00");
  ctx.fillStyle = glow;
  ctx.fillRect(-stretch * 1.12, -stretch * 1.12, stretch * 2.24, stretch * 2.24);
  ctx.strokeStyle = "#86d6ffbe";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, stretch * 0.36, stretch, 0, 0, FULL_CIRCLE);
  ctx.stroke();
  ctx.strokeStyle = "#efffff";
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(-stretch * 0.22, side * stretch * 0.14);
    ctx.lineTo(stretch * 0.55, side * stretch);
    ctx.moveTo(stretch * 0.14, side * stretch * 0.12);
    ctx.lineTo(stretch * 1.2, side * stretch * 0.38);
    if (effect.charged && settings.particles && !reducedMotion.matches) {
      ctx.moveTo(stretch * 0.55, side * stretch * 0.47);
      ctx.lineTo(stretch * 1.28, side * stretch * 0.66);
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawShieldAttacks() {
  for (const attack of shieldAttacks) {
    if (attack.primary || attack.travel <= 0) continue;
    if (attack.kind === "bash") drawShieldBash(attack);
    else drawShieldShockwave(attack);
  }
}

function drawBarriers() {
  for (const owner of [player, partner]) {
    if (!owner || owner.health <= 0 || !owner.barrier) continue;
    const phase = ((survivalTime - owner.barrierStartedAt) / BARRIER_TICK_INTERVAL) % 1;
    const radius = barrierRadius(owner.barrier);
    const pulseRadius = 6 + (radius - 6) * phase;
    ctx.save();
    ctx.translate(owner.x, owner.y);
    const glow = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius);
    glow.addColorStop(0, "#db77ff00");
    glow.addColorStop(0.82, "#db77ff14");
    glow.addColorStop(1, "#e29cfe40");
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, FULL_CIRCLE);
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#bf76f148";
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#efa5ffd0";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, pulseRadius, 0, FULL_CIRCLE);
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(201, 111, 247, ${0.46 * (1 - phase)})`;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = `rgba(253, 210, 255, ${0.82 * (1 - phase)})`;
    ctx.stroke();
    ctx.restore();
  }
}

function drawGuardianShield(owner) {
  if (owner.health <= 0 || owner.guardianShield <= 0 || owner.guardianShieldTime <= 0) return;
  const radius = owner.radius + 9;
  const timeLeft = owner.guardianShieldTime / GUARDIAN_SHIELD_DURATION;
  ctx.save();
  ctx.translate(owner.x, owner.y);
  const glow = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius);
  glow.addColorStop(0, "#56c7ff00");
  glow.addColorStop(1, "#79ddff59");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, FULL_CIRCLE);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#71cfff";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4, -Math.PI / 2, -Math.PI / 2 + FULL_CIRCLE * timeLeft);
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = "#dbf6ff";
  ctx.stroke();
  ctx.restore();
}

function drawSpecialFighter(fighter) {
  const dash = fighter.saberDash;
  if (dash) {
    const length = Math.min(dash.travel + 15, 128);
    const start = offsetTarget(fighter, dash.angle + Math.PI, length);
    drawBladeStreak(start.x, start.y, dash.angle, length + 23, 28, 1);
    for (const side of [-1, 1]) {
      const trace = offsetTarget(start, dash.angle + side * Math.PI / 2, 11);
      drawBladeStreak(trace.x, trace.y, dash.angle, length * 0.85, 6, 0.64);
    }
    return;
  }
  if (fighter.rampageTimer > 0) {
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    const aura = ctx.createRadialGradient(0, 0, 18, 0, 0, 55);
    aura.addColorStop(0, "#ffb64f00");
    aura.addColorStop(0.5, "#ff8c3457");
    aura.addColorStop(1, "#ff571800");
    ctx.fillStyle = aura;
    ctx.fillRect(-55, -55, 110, 110);
    ctx.strokeStyle = "#ffac59bd";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const angle = survivalTime * 4 + FULL_CIRCLE * i / 3;
      ctx.beginPath();
      ctx.arc(0, 0, 36 + i * 3, angle, angle + 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }
  const shieldBash = fighter.shieldBashing
    ? shieldAttacks.find(attack => attack.primary && attack.ownerIndex === (fighter === partner ? 1 : 0))
    : null;
  if (shieldBash && (shieldBash.head ?? shieldBash.travel) > fighter.radius && !shieldBash.retractTime) drawShieldBash(shieldBash);
  // Keep the headband and eyes visible when aiming above the fighter.
  const shield = fighter.weapon === "shield";
  const raisedShield = shield && Math.sin(shieldBash?.angle ?? fighter.shieldAngle) < -0.45;
  if (fighter.weapon === "bow") drawHeldBow(fighter);
  if (raisedShield) drawHeldShield(fighter, shieldBash);
  fighter.draw();
  if (fighter.bowCharge) drawBowCharge(fighter);
  if (shield && !raisedShield) drawHeldShield(fighter, shieldBash);
}

function drawHeldBow(owner) {
  const charge = owner.bowCharge;
  const tension = charge ? clamp(charge.seconds / bowChargeLimit(owner), 0, 1) : 0;
  const grip = owner.radius + 11;
  const tip = grip - 9 - 6 * tension;
  const span = 23 - 3 * tension;
  const string = tip - 13 * tension;
  ctx.save();
  ctx.translate(owner.x, owner.y);
  ctx.rotate(owner.bowAngle);
  if (owner.health <= 0) ctx.globalAlpha *= 0.42;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.strokeStyle = "#141217";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(owner.radius - 14, 9);
  ctx.quadraticCurveTo(grip - 7, 9, grip, 0);
  ctx.stroke();
  ctx.fillStyle = "#c59a72";
  ctx.beginPath();
  ctx.arc(grip - 1, 0, 4.5, 0, FULL_CIRCLE);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(tip, -span);
  ctx.quadraticCurveTo(grip + 8, -15, grip, 0);
  ctx.quadraticCurveTo(grip + 8, 15, tip, span);
  ctx.strokeStyle = "#241716";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = "#cf9861";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.strokeStyle = "#ffe6b7";
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(tip, -span);
  ctx.lineTo(string, 0);
  ctx.lineTo(tip, span);
  ctx.stroke();
  ctx.fillStyle = "#719f63";
  ctx.fillRect(grip - 3, -5, 6, 10);

  if (charge) {
    const arrowTip = string + 36;
    ctx.save();
    ctx.scale(1, bowArrowWidthScale(owner));
    ctx.strokeStyle = "#f4daac";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(string, 0);
    ctx.lineTo(arrowTip, 0);
    ctx.stroke();
    ctx.fillStyle = "#a9df8b";
    ctx.fillRect(string, -3.4, 7, 6.8);
    ctx.fillStyle = tension >= 0.99 ? "#fff2a1" : "#cbe9ab";
    ctx.beginPath();
    ctx.moveTo(arrowTip + 6, 0);
    ctx.lineTo(arrowTip - 1, -3.9);
    ctx.lineTo(arrowTip - 1, 3.9);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#c59a72";
    ctx.beginPath();
    ctx.arc(string - 2, 1, 3.7, 0, FULL_CIRCLE);
    ctx.fill();
  }
  ctx.restore();
}

function drawBowCharge(owner) {
  const seconds = owner.bowCharge.seconds;
  const max = bowChargeLimit(owner);
  const { label } = bowShotStats(owner, seconds);
  const x = clamp(owner.x, 65, WIDTH - 65);
  const y = Math.max(42, owner.y - (partner ? 72 : 54));
  ctx.save();
  ctx.fillStyle = "#100d13dd";
  ctx.fillRect(x - 42, y, 84, 7);
  ctx.fillStyle = seconds >= BOW_FULL_DRAW_TIME - 1e-8 ? "#ffe286" : "#a8db82";
  ctx.fillRect(x - 41, y + 1, 82 * seconds / max, 5);
  ctx.fillStyle = "#171310";
  const markers = owner.supercharge > 0 ? [BOW_QUICK_DRAW_LIMIT, BOW_FULL_DRAW_TIME] : [BOW_QUICK_DRAW_LIMIT];
  for (const marker of markers) ctx.fillRect(x - 41 + 82 * marker / max, y, 2, 7);
  ctx.fillStyle = "#fff5d5";
  ctx.textAlign = "center";
  ctx.font = "bold 12px Arial";
  ctx.fillText(label, x, y - 4);
  ctx.restore();
}

function drawEnemyMark(zombie) {
  const pulse = (Math.sin(survivalTime * 11) + 1) / 2;
  ctx.save();
  ctx.translate(zombie.x + (zombie.stunTimer > 0 ? 26 : 0), zombie.y - zombie.radius - 19);
  const color = `rgb(255, ${Math.round(75 + pulse * 154)}, ${Math.round(41 + pulse * 167)})`;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 9 + pulse * 1.5, 0, FULL_CIRCLE);
  ctx.moveTo(-9, -9);
  ctx.lineTo(9, 9);
  ctx.moveTo(-9, 9);
  ctx.lineTo(9, -9);
  ctx.stroke();
  ctx.restore();
}

function drawSwirlingBlades(owner, swing, fade) {
  const progress = easeKatanaProgress(swing.elapsed / swing.duration);
  ctx.save();
  ctx.translate(owner.x, owner.y);
  ctx.globalAlpha *= fade;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const start = swing.angle + FULL_CIRCLE * (progress + i / 3);
    const radius = swing.range * (0.7 + 0.13 * i);
    const sweep = 0.82 + Math.sin(progress * Math.PI) * 0.65;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start - sweep, start);
    ctx.strokeStyle = i === 2 ? "#ff638e9c" : "#ef515d6b";
    ctx.lineWidth = 15 - i * 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius + 1, start - sweep * 0.84, start);
    ctx.strokeStyle = "#fff2df";
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.fillStyle = "#ffb87b";
    for (let spark = 0; spark < 4; spark++) {
      const angle = start - spark * 0.14;
      const reach = radius + 6 + spark * 3;
      ctx.fillRect(Math.cos(angle) * reach, Math.sin(angle) * reach, 2, 2);
    }
  }
  ctx.restore();
}
