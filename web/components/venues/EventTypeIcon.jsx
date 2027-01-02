"use client";

import {
  Cake,
  Baby,
  Calendar,
  Music,
  Users,
  Gem,
  Heart,
  Mic,
  GlassWater,
  Utensils,
  Camera
} from "lucide-react";

const ICON_MAP = {
  Cake,
  Baby,
  Calendar,
  Music,
  Users,
  Gem,
  Heart,
  Mic,
  GlassWater,
  Utensils,
  Camera
};

export default function EventTypeIcon({ iconName, className = "", size = 22 }) {
  const Icon = ICON_MAP[iconName] || Calendar;
  return <Icon size={size} className={className} aria-hidden="true" />;
}