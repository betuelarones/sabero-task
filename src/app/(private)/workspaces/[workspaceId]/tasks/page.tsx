import { WorkspaceTasksView } from "@/features/tasks/workspace-tasks-view";

export default async function TasksPage({ params }: PageProps<"/workspaces/[workspaceId]/tasks">) {
  const { workspaceId } = await params;
  return <WorkspaceTasksView workspaceId={workspaceId} onlyMine={false} />;
}
