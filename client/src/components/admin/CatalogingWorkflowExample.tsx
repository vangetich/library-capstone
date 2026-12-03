"use client";

import { useState, type FormEvent } from "react";
import {
  ArchivalButton,
  ArchivalFormSection,
  ArchivalInput,
  ArchivalSelect,
  ArchivalTextarea,
} from "../ui/ArchivalFormControls";
import { ArchivalDrawer } from "../ui/ArchivalDrawer";
import { ArchivalConfirmDialog } from "../ui/ArchivalConfirmDialog";
import { useArchivalToast } from "../ui/ArchivalToast";

export function CatalogingWorkflowExample({
  onSaveVolume,
  onDeleteVolume,
}: {
  onSaveVolume: (formData: FormData) => Promise<void>;
  onDeleteVolume: (id: string) => Promise<void>;
}) {
  const { notify } = useArchivalToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveVolume(new FormData(e.currentTarget));
      setDrawerOpen(false);
      notify({
        title: "VOLUME CATALOGED",
        message: "Record committed to the AthenaLib register.",
        tone: "olive",
      });
    } catch {
      notify({
        title: "SUBMISSION FAILED",
        message: "Verify required bibliographic fields and retry.",
        tone: "oxblood",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <ArchivalButton onClick={() => setDrawerOpen(true)}>
        + Acquire Volume
      </ArchivalButton>

      <ArchivalDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow="CATALOGING / NEW ACQUISITION"
        title="Register Classical Volume"
        subtitle="Changes persist directly to the live catalog index."
        size="lg"
        footer={
          <>
            <ArchivalButton
              variant="destructive"
              size="sm"
              className="mr-auto"
              onClick={() => setDeleteOpen(true)}
            >
              Remove Volume
            </ArchivalButton>
            <ArchivalButton
              variant="secondary"
              onClick={() => setDrawerOpen(false)}
            >
              Cancel
            </ArchivalButton>
            <ArchivalButton
              type="submit"
              form="acquire-volume-form"
              isLoading={saving}
              loadingLabel="Saving..."
            >
              Save Record
            </ArchivalButton>
          </>
        }
      >
        <form id="acquire-volume-form" onSubmit={handleSubmit}>
          <ArchivalFormSection
            index="01"
            title="BIBLIOGRAPHIC"
            description="Canonical title, author, and call number."
          >
            <ArchivalInput
              name="title"
              label="Canonical Title"
              placeholder="e.g., Letters on Ethics"
              required
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ArchivalInput
                name="author"
                label="Author"
                placeholder="e.g., Seneca"
                required
              />
              <ArchivalInput
                name="callNumber"
                label="Call Number / ISBN"
                mono
                placeholder="LA.STO.008"
              />
            </div>
          </ArchivalFormSection>

          <ArchivalFormSection
            index="02"
            title="TAXONOMY & ERA"
            description="Maps volume binding tone and index classification."
          >
            <ArchivalSelect
              name="era"
              label="Historical Era"
              placeholder="Select era..."
              required
              options={[
                { value: "Ancient World", label: "Ancient World" },
                { value: "Classical Antiquity", label: "Classical Antiquity" },
                { value: "Late Antiquity", label: "Late Antiquity" },
                { value: "Medieval", label: "Medieval" },
                {
                  value: "Renaissance & Early Modern",
                  label: "Renaissance & Early Modern",
                },
                { value: "19th Century", label: "19th Century" },
                { value: "20th Century", label: "20th Century" },
              ]}
            />
            <ArchivalTextarea
              name="provenanceNote"
              label="Provenance & Shelf Notes"
              hint="OPTIONAL"
              placeholder="Translator, edition series, or physical shelf location..."
            />
          </ArchivalFormSection>
        </form>
      </ArchivalDrawer>

      <ArchivalConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Expunge volume from catalog?"
        description="This permanently removes the bibliographic record and its shelf holdings from AthenaLib."
        recordLabel="LA.STO.008 · Seneca — Letters on Ethics"
        confirmPhrase="LA.STO.008"
        confirmLabel="Expunge Volume"
        onConfirm={async () => {
          await onDeleteVolume("la-sto-008");
          setDeleteOpen(false);
          setDrawerOpen(false);
          notify({
            title: "RECORD EXPUNGED",
            message: "Volume removed from the active catalog.",
            tone: "ochre",
          });
        }}
      />
    </>
  );
}
