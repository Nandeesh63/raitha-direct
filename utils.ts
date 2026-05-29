import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatWeight(kg: number): string {
  if (kg >= 1000) return `${(kg / 1000).toFixed(1)} tonnes`;
  return `${kg.toFixed(1)} kg`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now  = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7)  return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return formatDate(dateStr);
}

export function getInitials(name: string | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

export function gradeColor(grade: string): string {
  switch (grade) {
    case 'A+': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'A':  return 'bg-green-100 text-green-800 border-green-200';
    case 'B':  return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'C':  return 'bg-orange-100 text-orange-800 border-orange-200';
    default:   return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

export function statusColor(status: string): string {
  switch (status) {
    case 'AVAILABLE': return 'bg-green-100 text-green-700';
    case 'SOLD':      return 'bg-blue-100 text-blue-700';
    case 'EXPIRED':   return 'bg-red-100 text-red-700';
    default:          return 'bg-gray-100 text-gray-700';
  }
}

export function normalizeIndianPhone(raw: string): string {
  const cleaned = raw.replace(/\D/g, '');
  if (cleaned.startsWith('91') && cleaned.length === 12) return `+${cleaned}`;
  if (cleaned.length === 10) return `+91${cleaned}`;
  return raw;
}

export function maskPhone(phone: string): string {
  if (phone.length < 4) return phone;
  return phone.slice(0, -4).replace(/\d/g, '*') + phone.slice(-4);
}
