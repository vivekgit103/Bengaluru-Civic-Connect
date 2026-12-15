const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

export const resolveImageUrl = (photoUrl) => {
  if (!photoUrl) return '';
  if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    return photoUrl;
  }
  return `${SERVER_URL}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatShortDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getSlaBadgeInfo = (complaint) => {
  if (!complaint) return { isOverdue: false, text: '' };
  if (complaint.status === 'Resolved') {
    return { isOverdue: false, isResolved: true, text: 'Resolved within workflow' };
  }

  const now = Date.now();
  const deadline = new Date(complaint.slaDeadline).getTime();
  const diffMs = deadline - now;

  if (diffMs < 0 || complaint.isOverdue) {
    const overdueMs = Math.max(0, now - deadline);
    const hours = Math.max(1, Math.ceil(overdueMs / (1000 * 60 * 60)));
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    const text =
      days > 0
        ? `Overdue by ${days}d ${remHours}h`
        : `Overdue by ${hours}h`;
    return { isOverdue: true, isResolved: false, text };
  }

  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minsLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const text =
    hoursLeft >= 24
      ? `${Math.floor(hoursLeft / 24)}d ${hoursLeft % 24}h left`
      : hoursLeft > 0
      ? `${hoursLeft}h ${minsLeft}m left`
      : `${Math.max(1, minsLeft)}m left`;

  return { isOverdue: false, isResolved: false, text };
};

