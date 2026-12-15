"use client";
import { useState } from "react";
import Link from "next/link";
import { Card, btnPrimary, inputCls, labelCls } from "@/components/workspace/ui";
import { UploadBox } from "../book/client-shared";

export interface FileProjectOption {
  id: string;
  title: string;
  status: string;
}

export default function FilesUploadClient({
  clientId,
  projects,
}: {
  clientId: string;
  projects: FileProjectOption[];
}) {
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? "");

  if (!projects.length) {
    return (
      <Card>
        <h2 className="text-sm font-semibold text-aviation-950">Upload a file</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Files belong to a project. Book a session first, then upload your source files here.
        </p>
        <Link href="/workspace/book" className={`${btnPrimary} mt-4`}>
          Book a Session
        </Link>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="text-sm font-semibold text-aviation-950">Upload a file</h2>
      <p className="mt-1 text-sm text-ink-muted">Choose the project this file belongs to.</p>
      <div className="mt-4 max-w-md">
        <label htmlFor="uploadProject" className={labelCls}>Project</label>
        <select
          id="uploadProject"
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className={inputCls}
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4">
        {projectId ? (
          <UploadBox key={projectId} clientId={clientId} projectId={projectId} label="Upload submission file" />
        ) : null}
      </div>
    </Card>
  );
}
