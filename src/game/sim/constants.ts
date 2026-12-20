// Feel constants for the run. Units: metres and seconds.
export const LANE_X = [-2.3, 0, 2.3] as const;
export const BASE_Y = 1.25;
export const DIVE_Y = 0.42;

export const START_SPEED = 13;
export const MAX_SPEED = 32;
export const SPEED_GAIN = 0.22;

export const JUMP_VELOCITY = 9.5;
export const GRAVITY = 24;
export const FAST_FALL = -16;
export const DIVE_TIME = 0.75;
export const DIVE_RATE = 16;
export const LANE_SNAP = 14;

export const SPAWN_AHEAD = 150;
export const DESPAWN_BEHIND = 12;
export const FIRST_ROW_AT = 40;

export const HIT_DEPTH = 0.7;
export const HIT_LANE = 0.95;
/** Swim higher than this to clear a low obstacle. */
export const LOW_CLEAR_Y = 2.05;
/** Dive lower than this to pass under a high obstacle. */
export const HIGH_CLEAR_Y = 0.8;

export const PEARL_VALUE = 10;

export const SHARK_START_GAP = 3.4;
export const SHARK_FAR_GAP = 10.5;
export const SHARK_MENU_GAP = 6.5;
export const SHARK_CATCH_GAP = 1.9;

/** Seconds each power-up lasts once picked up. */
export const POWER_TIME = { magnet: 8, shield: 12, double: 10 } as const;
/** A power-up appears every POWER_ROWS_MIN..(MIN + SPREAD) obstacle rows. */
export const POWER_ROWS_MIN = 5;
export const POWER_ROWS_SPREAD = 4;
/** Magnet: how far ahead pearls start flying in, and how fast (1 / seconds to arrive). */
export const MAGNET_REACH = 11;
export const MAGNET_PULL = 5;

/** Clipping a low or high obstacle: the shark stays close this long; a second clip in that time ends the run. */
export const STUMBLE_TIME = 6;
/** Seconds after a stumble or a popped shield during which nothing can hit the fish. */
export const STUMBLE_SAFE = 1;
export const STUMBLE_SLOW = 0.8;
export const SHARK_CLOSE_GAP = 3.7;
