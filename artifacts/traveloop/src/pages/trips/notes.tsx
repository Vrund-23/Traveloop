import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useListNotes, getListNotesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";

export default function TripNotes() {
  const [, params] = useRoute("/trips/:id/notes");
  const tripId = Number(params?.id);

  const { data: notes, isLoading } = useListNotes(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getListNotesQueryKey(tripId)
    }
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}>
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Trip Journal & Notes</h1>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> New Note
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {notes && notes.length > 0 ? (
            notes.map(note => (
              <Card key={note.id} className="h-full">
                <CardContent className="p-4 flex flex-col h-full">
                  <p className="text-sm text-muted-foreground mb-2">
                    {new Date(note.createdAt).toLocaleDateString()}
                  </p>
                  <p className="flex-1 whitespace-pre-wrap">{note.content}</p>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full p-8 text-center border border-dashed rounded-lg bg-muted/20">
              <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No notes added yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
