import { Inbox } from "lucide-react";
import { ReactNode } from "react";

export function EmptyState({ 
  title, 
  description, 
  icon = <Inbox className="h-10 w-10 text-muted-foreground" />,
  action
}: { 
  title: string; 
  description: string; 
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center min-h-[400px] border border-dashed rounded-xl bg-muted/20">
      <div className="h-20 w-20 rounded-full bg-muted/50 flex items-center justify-center mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      <p className="text-muted-foreground max-w-md mb-6">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
}
