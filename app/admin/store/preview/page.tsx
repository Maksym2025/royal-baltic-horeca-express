import { notFound } from "next/navigation";
import { rehearsal } from "@/lib/rehearsal";
import { offers } from "@/lib/server/preview-offers";
import { Editor } from "@/components/express/workspace";
export default async function DraftEditor() {
  if (!rehearsal()) notFound();
  return <Editor rows={await offers(true)} />;
}
