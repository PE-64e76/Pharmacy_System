import { cn } from "@/lib/utils";

interface TabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div className={cn("flex items-center gap-1 overflow-x-auto border-b border-ink-100", className)}>
      {items.map((item) => (
        <button
          key={item.value}
          onClick={() => onChange(item.value)}
          className={cn(
            "relative flex shrink-0 items-center gap-1.5 px-4 py-3 text-sm font-semibold transition-colors",
            value === item.value ? "text-brand-700" : "text-ink-500 hover:text-ink-800"
          )}
        >
          {item.icon}
          {item.label}
          {value === item.value && (
            <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-brand-600" />
          )}
        </button>
      ))}
    </div>
  );
}
