import React from 'react';
import {
  Atom,
  Briefcase,
  Brush,
  Camera,
  Cpu,
  Gamepad2,
  HeartHandshake,
  Music,
  Palette,
  PenTool,
  Rocket,
  Trophy,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import { InterestCategory } from '../types/launchpad';

interface CategoryIconProps {
  category: InterestCategory;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, className = 'w-4 h-4' }) => {
  const iconName = CATEGORY_MAP[category]?.iconName || 'Rocket';

  switch (iconName) {
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Palette':
      return <Palette className={className} />;
    case 'Music':
      return <Music className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'HeartHandshake':
      return <HeartHandshake className={className} />;
    case 'Brush':
      return <Brush className={className} />;
    case 'Atom':
      return <Atom className={className} />;
    case 'Gamepad2':
      return <Gamepad2 className={className} />;
    case 'PenTool':
      return <PenTool className={className} />;
    case 'Camera':
      return <Camera className={className} />;
    case 'Rocket':
    default:
      return <Rocket className={className} />;
  }
};
