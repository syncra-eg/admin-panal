import { getDictionary } from "@/i18n/dictionaries";
import { load } from "@/lib/db/repo";
import { taskOptions } from "@/components/forms/options";
import { TasksBoard } from "./tasks-board";

export default async function TasksPage({ params }: PageProps<"/[lang]/admin/tasks">) {
  const { lang } = await params;
  const t = await getDictionary();
  const { user, data, now } = await load();
  return (
    <TasksBoard
      lang={lang} now={now} me={user.id} tasks={data.tasks}
      users={data.users.map((u) => ({ id: u.id, name: u.name, initials: u.initials }))}
      options={taskOptions(data)}
      t={{ tk: t.tk, enums: t.enums }}
    />
  );
}
