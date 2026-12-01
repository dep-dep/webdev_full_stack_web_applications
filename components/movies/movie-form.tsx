/**
 * File: components/movies/movie-form.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The form admins use to add a new movie or edit an existing one.
 * Inputs: an optional existing movie (edit mode; leave it out for add mode), the title,
 * actor names and release year the admin types, and callbacks for finishing or cancelling.
 * Processing: the fields are controlled with useState so typed values are never lost.
 * Actors are entered one per row, with buttons to add and remove rows. On submit, the
 * values are checked in the browser against the Zod movie schema (validateMovie() in
 * schemas/movie.ts); if anything is wrong the form
 * is not sent and each problem is shown under its field. Valid data is sent to the
 * addMovie/updateMovie server action through useActionState, which validates it again,
 * saves it, and returns either a success message or errors to display.
 * Output: inline error messages, a disabled "Saving..." state while the request runs,
 * and a call to onDone(message) once the movie is saved.
 */

"use client";

import { Plus, X } from "lucide-react";
import { useActionState, useId, useState, type FormEvent } from "react";

import { addMovie, updateMovie } from "@/app/movies/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Movie } from "@/lib/types";
import {
  ACTOR_NAME_MAX_LENGTH,
  ACTORS_MAX_COUNT,
  TITLE_MAX_LENGTH,
  validateMovie,
  type MovieFieldErrors,
  type MovieFormState,
} from "@/schemas/movie";

type MovieFormProps = {
  movie?: Movie; // present = edit mode, absent = add mode
  onDone: (message: string) => void;
  onCancel: () => void;
};

const INITIAL_STATE: MovieFormState = { status: "idle" };

export function MovieForm({ movie, onDone, onCancel }: MovieFormProps) {
  const isEditing = movie !== undefined;
  const fieldIdPrefix = useId();

  // -------------------------------------------------------------------------
  // Form field state (controlled inputs keep their values after a failed save)
  // -------------------------------------------------------------------------
  const [title, setTitle] = useState(movie?.title ?? "");
  const [actors, setActors] = useState<string[]>(
    movie && movie.actors.length > 0 ? movie.actors : [""],
  );
  const [releaseYear, setReleaseYear] = useState(
    movie ? String(movie.release_year) : "",
  );
  const [clientErrors, setClientErrors] = useState<MovieFieldErrors>({});

  // -------------------------------------------------------------------------
  // Server action: save, then tell the parent when it worked
  // -------------------------------------------------------------------------
  const [serverState, formAction, isSaving] = useActionState(
    async (previousState: MovieFormState, formData: FormData) => {
      const saveAction = isEditing ? updateMovie : addMovie;
      const result = await saveAction(previousState, formData);
      if (result.status === "success") {
        onDone(result.message ?? "Saved.");
      }
      return result;
    },
    INITIAL_STATE,
  );

  // Browser-side errors win; otherwise show what the server sent back
  const fieldErrors: MovieFieldErrors = {
    ...serverState.fieldErrors,
    ...clientErrors,
  };

  // -------------------------------------------------------------------------
  // Event handlers
  // -------------------------------------------------------------------------

  /** Validate in the browser first; stop the submission if anything is wrong. */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const validation = validateMovie({ title, actors, releaseYear });
    if (!validation.ok) {
      event.preventDefault();
      setClientErrors(validation.errors);
      return;
    }
    setClientErrors({});
  };

  /** Clear a field's browser-side error as soon as the user edits that field. */
  const clearError = (field: keyof MovieFieldErrors) => {
    setClientErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const handleActorChange = (rowIndex: number, newName: string) => {
    setActors((previous) =>
      previous.map((name, index) => (index === rowIndex ? newName : name)),
    );
    clearError("actors");
  };

  const handleAddActorRow = () => {
    setActors((previous) => [...previous, ""]);
  };

  const handleRemoveActorRow = (rowIndex: number) => {
    // Always keep at least one row to type into
    setActors((previous) =>
      previous.length === 1 ? [""] : previous.filter((_, index) => index !== rowIndex),
    );
  };

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------
  const titleId = `${fieldIdPrefix}-title`;
  const yearId = `${fieldIdPrefix}-year`;
  const actorsLabelId = `${fieldIdPrefix}-actors`;

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-sm"
    >
      <h2 className="text-lg font-semibold">
        {isEditing ? `Edit "${movie.title}"` : "Add a movie"}
      </h2>

      {isEditing && <input type="hidden" name="id" value={movie.id} />}

      <fieldset disabled={isSaving} className="flex flex-col gap-5">
        {/* Title */}
        <div className="flex flex-col gap-2">
          <Label htmlFor={titleId}>Title</Label>
          <Input
            id={titleId}
            name="title"
            value={title}
            maxLength={TITLE_MAX_LENGTH}
            placeholder="e.g. The Matrix"
            aria-invalid={fieldErrors.title ? true : undefined}
            aria-describedby={fieldErrors.title ? `${titleId}-error` : undefined}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError("title");
            }}
          />
          <FieldError id={`${titleId}-error`} message={fieldErrors.title} />
        </div>

        {/* Actors: one input per actor */}
        <div
          role="group"
          aria-labelledby={actorsLabelId}
          className="flex flex-col gap-2"
        >
          <Label id={actorsLabelId}>Actors</Label>
          {actors.map((actorName, rowIndex) => (
            <div key={rowIndex} className="flex gap-2">
              <Input
                name="actors"
                value={actorName}
                maxLength={ACTOR_NAME_MAX_LENGTH}
                placeholder={rowIndex === 0 ? "e.g. Keanu Reeves" : "Another actor"}
                aria-label={`Actor ${rowIndex + 1}`}
                aria-invalid={fieldErrors.actors ? true : undefined}
                onChange={(event) => handleActorChange(rowIndex, event.target.value)}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove actor ${rowIndex + 1}`}
                onClick={() => handleRemoveActorRow(rowIndex)}
              >
                <X size={16} />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            disabled={actors.length >= ACTORS_MAX_COUNT}
            onClick={handleAddActorRow}
          >
            <Plus size={16} /> Add actor
          </Button>
          <FieldError message={fieldErrors.actors} />
        </div>

        {/* Release year (text, not type="number", so our own messages are shown) */}
        <div className="flex flex-col gap-2">
          <Label htmlFor={yearId}>Release year</Label>
          <Input
            id={yearId}
            name="releaseYear"
            value={releaseYear}
            inputMode="numeric"
            maxLength={4}
            placeholder="e.g. 1999"
            className="max-w-32"
            aria-invalid={fieldErrors.releaseYear ? true : undefined}
            aria-describedby={fieldErrors.releaseYear ? `${yearId}-error` : undefined}
            onChange={(event) => {
              setReleaseYear(event.target.value);
              clearError("releaseYear");
            }}
          />
          <FieldError id={`${yearId}-error`} message={fieldErrors.releaseYear} />
        </div>
      </fieldset>

      {/* Form-level message from the server (permission problems, database errors) */}
      {serverState.status === "error" && serverState.message && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {serverState.message}
        </p>
      )}

      {/* Buttons */}
      <div className="flex gap-2">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : isEditing ? "Save changes" : "Add movie"}
        </Button>
        <Button type="button" variant="outline" disabled={isSaving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Red message under a field; renders nothing when there is no error. */
function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}
