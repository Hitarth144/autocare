import React from 'react';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { tokens } from '../../theme/tokens';

export const SYSTEM_ICON_MAP = {
  Engine: 'engine-outline',
  Battery: 'car-battery',
  Brakes: 'car-brake-alert',
  Tyres: 'tire',
  Suspension: 'car-cog',
  Transmission: 'car-shift-pattern',
  'Cooling System': 'coolant-temperature',
  'Electrical System': 'lightning-bolt-outline',
};

export function getSystemIconName(systemName) {
  return SYSTEM_ICON_MAP[systemName] || 'wrench-outline';
}

/**
 * Central Icon wrapper:
 * - Uses Feather for general UI icons
 * - Uses MaterialCommunityIcons for the 8 vehicle systems (or when family="mci")
 */
export default function Icon({ name, family = 'feather', size = 20, color = tokens.colors.textSecondary, style }) {
  if (family === 'mci' || Object.values(SYSTEM_ICON_MAP).includes(name) || name === 'wrench-outline' || name === 'car-outline') {
    return <MaterialCommunityIcons name={name} size={size} color={color} style={style} />;
  }
  return <Feather name={name} size={size} color={color} style={style} />;
}
