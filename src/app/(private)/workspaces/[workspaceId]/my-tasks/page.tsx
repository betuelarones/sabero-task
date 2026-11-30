import { WorkspaceTasksView } from "@/features/tasks/workspace-tasks-view";

export default async function MyTasksPage({ params }: PageProps<"/workspaces/[workspaceId]/my-tasks">) {
  const { workspaceId } = await params;
  return <WorkspaceTasksView workspaceId={workspaceId} onlyMine />;
}
