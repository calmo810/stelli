import {
  Camera, GraduationCap, Heart, Megaphone, Moon, Music, Newspaper, Package, PartyPopper, Trophy, UserRound, Users,
} from 'lucide-react';

/** One icon per shoot type in src/lib/creatorProfile.js SHOOTS; anything new falls back to the camera. */
export const SHOOT_ICONS = {
  Portraits: Camera, Graduation: GraduationCap, Couples: Heart, Events: PartyPopper, Nightlife: Moon, Editorial: Newspaper,
  Commercial: Megaphone, 'Music Videos': Music, Product: Package, Family: Users, Sports: Trophy, Headshots: UserRound,
};

export const SHOOT_TINTS = ['fc-t-lime', 'fc-t-sky', 'fc-t-blush', 'fc-t-butter', 'fc-t-lilac', 'fc-t-peach'];

export const iconFor = (shoot) => SHOOT_ICONS[shoot] || Camera;
