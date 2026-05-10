import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, FileText, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useListNotes, getListNotesQueryKey,
  useCreateNote, useUpdateNote, useDeleteNote,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Note } from "@workspace/api-client-react";

export default function TripNotes() {
  const [, params] = useRoute("/trips/:id/notes");
  const tripId = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: notes = [], isLoading } = useListNotes(tripId, {
    query: { enabled: !!tripId, queryKey: getListNotesQueryKey(tripId) },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: getListNotesQueryKey(tripId) });

  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  const [open, setOpen] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [content, setContent] = useState("");

  const openCreate = () => { setEditNote(null); setContent(""); setOpen(true); };
  const openEdit = (note: Note) => { setEditNote(note); setContent(note.content); setOpen(true); };

  const handleSave = async () => {
    if (!content.trim()) { toast({ title: "Note cannot be empty", variant: "destructive" }); return; }
    try {
      if (editNote) {
        await updateNote.mutateAsync({ noteId: editNote.id, data: { content: content.trim() } });
        toast({ title: "Note updated!" });
      } else {
        await createNote.mutateAsync({ tripId, data: { content: content.trim() } });
        toast({ title: "Note saved!" });
      }
      setOpen(false); setContent(""); setEditNote(null);
      invalidate();
    } catch {
      toast({ title: "Failed to save note", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteNote.mutateAsync({ noteId: id });
      toast({ title: "Note deleted" });
      invalidate();
    } catch {
      toast({ title: "Failed to delete note", variant: "destructive" });
    }
  };

  const isPending = createNote.isPending || updateNote.isPending;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Trip Journal & Notes</h1>
          <p className="text-sm text-muted-foreground">{notes.length} note{notes.length !== 1 ? "s" : ""}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> New Note
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : notes.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="font-semibold text-lg mb-1">No notes yet</h3>
          <p className="text-muted-foreground mb-4">Jot down hotel info, contacts, reminders, or anything useful for your trip.</p>
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Write First Note</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes.map(note => (
            <Card key={note.id} className="group flex flex-col h-full border-border/50 hover:border-border transition-colors">
              <CardContent className="p-5 flex-1">
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{note.content}</p>
              </CardContent>
              <CardFooter className="px-5 py-3 border-t flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  {note.updatedAt && note.updatedAt !== note.createdAt && " · edited"}
                </p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(note)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(note.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={v => { setOpen(v); if (!v) { setEditNote(null); setContent(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editNote ? "Edit Note" : "New Note"}</DialogTitle></DialogHeader>
          <div>
            <Label className="sr-only">Note content</Label>
            <Textarea
              placeholder="Write your note here..."
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={7}
              className="resize-none"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editNote ? "Save Changes" : "Save Note"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
