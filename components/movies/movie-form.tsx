/**
 * File: components/movies/movie-form.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The form admins use to add a new movie or TV show, or edit an existing one.
 * Inputs: an optional existing movie (edit mode; leave it out for add mode), the type
 * (Movie or TV show), title, actor names and release year the admin enters, and
 * callbacks for finishing or cancelling.
 * Processing: the fields are controlled with useState so typed values are never lost.
 * Actors are entered one per row, with buttons to add and remove rows. On submit, the
 * values are checked in the browser against the Zod movie schema (validateMovie() in
 * schemas/movie.ts); if anything is wrong the form
 * is not sent and each problem is shown under its field. Valid data is sent to the
 * addMovie/updateMovie server action through useActionState, which validates it again,
 * saves it, and returns either a success message or errors to display.
 * Output: inline error messages, a disabled "Saving..." state while the request runs,
 * and a call to onDone(message) once the movie is saved.
 * Modified by Harderick (2026-12-01): added the Movie / TV show type picker (the year label and
 * submit button change wording for TV shows). In add mode the Title box is the OMDb
 * TitleAutocomplete; picking a suggestion fills in the type, actors and year
 * (handlePickFromOmdb), and admins can still edit everything or type it all by hand.
 */

"use client";

import { Plus, X } from "lucide-react";
import { useActionState, useId, useState, type FormEvent } from "react";

import type { OmdbTitleDetails } from "@/app/api/omdb/route";
import { addMovie, updateMovie } from "@/app/movies/actions";
import { TitleAutocomplete } from "@/components/movies/title-autocomplete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MEDIA_TYPES, type MediaType, type Movie } from "@/lib/types";
import { cn } from "@/lib/utils";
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
  const [mediaType, setMediaType] = useState<MediaType>(movie?.media_type ?? "movie");
  const isTvShow = mediaType === "tv_show";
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
    const validation = validateMovie({ title, actors, releaseYear, mediaType });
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

  /**
   * Fill the form with a title picked from the OMDb suggestions. Fields OMDb has no
   * data for are left as they were, so the admin can type them in.
   */
  const handlePickFromOmdb = (details: OmdbTitleDetails) => {
    setTitle(details.title);
    setMediaType(details.mediaType);
    if (details.actors.length > 0) setActors(details.actors);
    if (details.releaseYear !== null) setReleaseYear(String(details.releaseYear));
    setClientErrors({});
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
  const typeLabelId = `${fieldIdPrefix}-type`;

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-xl border bg-card p-5 shadow-sm"
    >
      <h2 className="text-lg font-semibold">
        {isEditing ? `Edit "${movie.title}"` : "Add a movie or TV show"}
      </h2>

      {isEditing && <input type="hidden" name="id" value={movie.id} />}

      <fieldset disabled={isSaving} className="flex flex-col gap-5">
        {/* Type: movie or TV show */}
        <div role="radiogroup" aria-labelledby={typeLabelId} className="flex flex-col gap-2">
          <Label id={typeLabelId}>Type</Label>
          <div className="flex gap-2">
            {MEDIA_TYPES.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  mediaType === option.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:bg-accent",
                )}
              >
                <input
                  type="radio"
                  name="mediaType"
                  value={option.value}
                  checked={mediaType === option.value}
                  className="sr-only"
                  onChange={() => {
                    setMediaType(option.value);
                    clearError("mediaType");
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
          <FieldError message={fieldErrors.mediaType} />
        </div>

        {/* Title */}
        <div className="flex flex-col gap-2">
          <Label htmlFor={titleId}>Title</Label>
          {isEditing ? (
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
          ) : (
            // Add mode: suggest titles from OMDb while typing
            <TitleAutocomplete
              id={titleId}
              value={title}
              maxLength={TITLE_MAX_LENGTH}
              placeholder="Start typing, e.g. The Matrix"
              invalid={Boolean(fieldErrors.title)}
              describedBy={fieldErrors.title ? `${titleId}-error` : undefined}
              onChange={(text) => {
                setTitle(text);
                clearError("title");
              }}
              onPick={handlePickFromOmdb}
            />
          )}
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
          <Label htmlFor={yearId}>{isTvShow ? "Year first aired" : "Release year"}</Label>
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
          {isSaving
            ? "Saving..."
            : isEditing
              ? "Save changes"
              : isTvShow
                ? "Add TV show"
                : "Add movie"}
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
