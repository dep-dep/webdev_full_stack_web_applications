/*
 * File: supabase/seed.sql
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Fills the movies table with sample movies so the movies page has
 * something to show during development and the demo.
 * Inputs: run in the Supabase SQL Editor AFTER supabase/schema.sql.
 * Processing: each movie is inserted only if a movie with the same title and release
 * year is not already there, so running this file twice does not create duplicates.
 * The movies span the 1940s to the 2020s and share some actors (Tom Hanks appears
 * twice), which gives the search and year filter features realistic data to test.
 * Output: 14 rows in public.movies, cleaned by the same trigger that checks app input.
 */

insert into public.movies (title, actors, release_year)
select seed.title, seed.actors, seed.release_year
from (
  values
    ('Casablanca',                        array['Humphrey Bogart', 'Ingrid Bergman', 'Paul Henreid'],               1942),
    ('The Godfather',                     array['Marlon Brando', 'Al Pacino', 'James Caan'],                         1972),
    ('Back to the Future',                array['Michael J. Fox', 'Christopher Lloyd', 'Lea Thompson'],             1985),
    ('Jurassic Park',                     array['Sam Neill', 'Laura Dern', 'Jeff Goldblum'],                         1993),
    ('Forrest Gump',                      array['Tom Hanks', 'Robin Wright', 'Gary Sinise'],                         1994),
    ('Pulp Fiction',                      array['John Travolta', 'Uma Thurman', 'Samuel L. Jackson'],                1994),
    ('The Shawshank Redemption',          array['Tim Robbins', 'Morgan Freeman', 'Bob Gunton'],                      1994),
    ('Toy Story',                         array['Tom Hanks', 'Tim Allen', 'Don Rickles'],                            1995),
    ('The Matrix',                        array['Keanu Reeves', 'Laurence Fishburne', 'Carrie-Anne Moss'],           1999),
    ('Spirited Away',                     array['Rumi Hiiragi', 'Miyu Irino', 'Mari Natsuki'],                       2001),
    ('The Dark Knight',                   array['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],                  2008),
    ('Inception',                         array['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page'],         2010),
    ('Parasite',                          array['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong'],                    2019),
    ('Everything Everywhere All at Once', array['Michelle Yeoh', 'Ke Huy Quan', 'Jamie Lee Curtis'],                 2022)
) as seed (title, actors, release_year)
where not exists (
  select 1
  from public.movies existing
  where existing.title = seed.title
    and existing.release_year = seed.release_year
);
