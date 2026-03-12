import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichNotiz } from '@/lib/enrich';
import type { EnrichedNotiz } from '@/types/enriched';
import type { Notiz, Kategorien } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Search, Tag, FileText, Pencil, Trash2, StickyNote, X, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { NotizDialog } from '@/components/dialogs/NotizDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

const CATEGORY_COLORS: Record<string, string> = {
  '0': 'bg-violet-500/10 text-violet-700 border-violet-200',
  '1': 'bg-blue-500/10 text-blue-700 border-blue-200',
  '2': 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
  '3': 'bg-amber-500/10 text-amber-700 border-amber-200',
  '4': 'bg-rose-500/10 text-rose-700 border-rose-200',
  '5': 'bg-indigo-500/10 text-indigo-700 border-indigo-200',
  '6': 'bg-teal-500/10 text-teal-700 border-teal-200',
};

function getCategoryColor(index: number) {
  return CATEGORY_COLORS[String(index % 7)];
}

export default function DashboardOverview() {
  const {
    notiz, kategorien,
    kategorienMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const [selectedKategorie, setSelectedKategorie] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<EnrichedNotiz | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [selectedNote, setSelectedNote] = useState<EnrichedNotiz | null>(null);

  const enrichedNotiz = useMemo(
    () => enrichNotiz(notiz, { kategorienMap }),
    [notiz, kategorienMap]
  );

  const categoryIndex = useMemo(() => {
    const map = new Map<string, number>();
    kategorien.forEach((k, i) => map.set(k.record_id, i));
    return map;
  }, [kategorien]);

  const filteredNotes = useMemo(() => {
    let notes = enrichedNotiz;
    if (selectedKategorie) {
      notes = notes.filter(n => {
        const id = extractRecordId(n.fields.kategorie_ref);
        return id === selectedKategorie;
      });
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      notes = notes.filter(n =>
        n.fields.titel?.toLowerCase().includes(q) ||
        n.fields.inhalt?.toLowerCase().includes(q) ||
        n.kategorie_refName?.toLowerCase().includes(q)
      );
    }
    return notes;
  }, [enrichedNotiz, selectedKategorie, searchQuery]);

  const notesPerCategory = useMemo(() => {
    const counts = new Map<string, number>();
    notiz.forEach(n => {
      const id = extractRecordId(n.fields.kategorie_ref);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    });
    return counts;
  }, [notiz]);

  const handleCreate = useCallback(async (fields: Notiz['fields']) => {
    await LivingAppsService.createNotizEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleEdit = useCallback(async (fields: Notiz['fields']) => {
    if (!editRecord) return;
    await LivingAppsService.updateNotizEntry(editRecord.record_id, fields);
    fetchAll();
    setSelectedNote(null);
  }, [editRecord, fetchAll]);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteNotizEntry(deleteTarget);
    if (selectedNote?.record_id === deleteTarget) setSelectedNote(null);
    fetchAll();
    setDeleteTarget(null);
  }, [deleteTarget, selectedNote, fetchAll]);

  const openCreate = useCallback(() => {
    setEditRecord(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((note: EnrichedNotiz, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditRecord(note);
    setDialogOpen(true);
  }, []);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Meine Notizen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {enrichedNotiz.length} {enrichedNotiz.length === 1 ? 'Notiz' : 'Notizen'} gesamt
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2 shrink-0">
          <Plus size={16} />
          Neue Notiz
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Notizen durchsuchen..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="pl-9 h-10"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Category sidebar */}
        <aside className="lg:w-56 shrink-0">
          <div className="bg-card border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Tag size={12} />
                Kategorien
              </p>
            </div>
            <div className="p-2 space-y-0.5">
              <button
                onClick={() => setSelectedKategorie(null)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                  selectedKategorie === null
                    ? 'bg-primary text-primary-foreground font-medium'
                    : 'text-foreground hover:bg-muted'
                }`}
              >
                <span className="flex items-center gap-2">
                  <FileText size={14} />
                  Alle Notizen
                </span>
                <span className={`text-xs rounded-full px-2 py-0.5 ${
                  selectedKategorie === null ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                }`}>
                  {enrichedNotiz.length}
                </span>
              </button>
              {kategorien.map((kat, idx) => {
                const count = notesPerCategory.get(kat.record_id) ?? 0;
                const isActive = selectedKategorie === kat.record_id;
                const colorClass = getCategoryColor(idx);
                return (
                  <button
                    key={kat.record_id}
                    onClick={() => setSelectedKategorie(isActive ? null : kat.record_id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-foreground hover:bg-muted'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${isActive ? 'bg-white' : colorClass.split(' ')[0].replace('bg-', 'bg-').replace('/10', '')}`} />
                      <span className="truncate">{kat.fields.kategorie_name ?? '—'}</span>
                    </span>
                    <span className={`text-xs rounded-full px-2 py-0.5 shrink-0 ml-1 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
              {kategorien.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4 px-2">
                  Keine Kategorien vorhanden
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* Notes grid */}
        <div className="flex-1 min-w-0">
          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                <StickyNote size={24} className="text-muted-foreground" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {searchQuery ? 'Keine Ergebnisse' : 'Noch keine Notizen'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {searchQuery
                    ? `Keine Notizen für "${searchQuery}" gefunden`
                    : 'Erstelle deine erste Notiz mit dem Button oben'}
                </p>
              </div>
              {!searchQuery && (
                <Button variant="outline" onClick={openCreate} className="gap-2">
                  <Plus size={14} />
                  Erste Notiz erstellen
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredNotes.map(note => {
                const katId = extractRecordId(note.fields.kategorie_ref);
                const katIdx = katId ? (categoryIndex.get(katId) ?? 0) : 0;
                const colorClass = getCategoryColor(katIdx);
                const isSelected = selectedNote?.record_id === note.record_id;
                return (
                  <div
                    key={note.record_id}
                    onClick={() => setSelectedNote(isSelected ? null : note)}
                    className={`group relative bg-card border rounded-2xl p-4 cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 ${
                      isSelected ? 'ring-2 ring-primary border-primary shadow-md' : 'hover:border-primary/30'
                    }`}
                  >
                    {/* Category badge */}
                    {note.kategorie_refName && (
                      <div className="mb-3">
                        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium ${colorClass}`}>
                          <Tag size={10} />
                          {note.kategorie_refName}
                        </span>
                      </div>
                    )}

                    {/* Title */}
                    <h3 className="font-semibold text-foreground text-sm leading-snug mb-2 line-clamp-2">
                      {note.fields.titel || <span className="text-muted-foreground italic">Kein Titel</span>}
                    </h3>

                    {/* Content preview */}
                    {note.fields.inhalt && (
                      <p className="text-xs text-muted-foreground line-clamp-3 mb-3 leading-relaxed">
                        {note.fields.inhalt}
                      </p>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-border/50">
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar size={10} />
                        {note.fields.datum ? formatDate(note.fields.datum) : formatDate(note.createdat)}
                      </span>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={e => openEdit(note, e)}
                          className="p-1.5 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                          title="Bearbeiten"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); setDeleteTarget(note.record_id); }}
                          className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          title="Löschen"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Note detail panel */}
      {selectedNote && (
        <div className="bg-card border rounded-2xl p-6 animate-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              {selectedNote.kategorie_refName && (() => {
                const katId = extractRecordId(selectedNote.fields.kategorie_ref);
                const katIdx = katId ? (categoryIndex.get(katId) ?? 0) : 0;
                return (
                  <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium mb-3 ${getCategoryColor(katIdx)}`}>
                    <Tag size={10} />
                    {selectedNote.kategorie_refName}
                  </span>
                );
              })()}
              <h2 className="text-xl font-bold text-foreground">
                {selectedNote.fields.titel || <span className="text-muted-foreground italic">Kein Titel</span>}
              </h2>
              {selectedNote.fields.datum && (
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Calendar size={11} />
                  {formatDate(selectedNote.fields.datum)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openEdit(selectedNote)}
                className="gap-1.5"
              >
                <Pencil size={13} />
                Bearbeiten
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedNote(null)}
                className="h-8 w-8"
              >
                <X size={14} />
              </Button>
            </div>
          </div>
          {selectedNote.fields.inhalt ? (
            <div className="prose prose-sm max-w-none text-foreground/80 whitespace-pre-wrap leading-relaxed text-sm">
              {selectedNote.fields.inhalt}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">Kein Inhalt</p>
          )}
        </div>
      )}

      {/* Dialogs */}
      <NotizDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={editRecord ? handleEdit : handleCreate}
        defaultValues={editRecord?.fields}
        kategorienList={kategorien}
        enablePhotoScan={AI_PHOTO_SCAN['Notiz']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Notiz löschen"
        description="Möchtest du diese Notiz wirklich löschen? Dieser Vorgang kann nicht rückgängig gemacht werden."
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <div className="flex gap-6">
        <Skeleton className="h-64 w-56 rounded-2xl shrink-0" />
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4 flex-1">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
