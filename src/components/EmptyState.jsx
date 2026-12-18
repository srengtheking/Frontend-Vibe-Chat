import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'Nothing here yet',
  message = 'There is nothing to display right now.',
  icon: Icon = Inbox,
  action,
}) {
  return (
    <div className="surface-card rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-3 max-w-md mx-auto">
      <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
        <Icon size={24} />
      </div>
      <div className="space-y-1">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">{title}</h3>
        <p className="text-slate-600 dark:text-slate-400 text-sm">{message}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
