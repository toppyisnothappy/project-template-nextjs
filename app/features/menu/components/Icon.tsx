import * as LucideIcons from 'lucide-react';

interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

export default function Icon({ name, className, size = 18 }: IconProps) {
  // Safe dynamic lookup, fallback to HelpCircle if icon name is unknown
  const LucideIcon = (LucideIcons as any)[name] || LucideIcons.HelpCircle;
  return <LucideIcon className={className} size={size} />;
}
