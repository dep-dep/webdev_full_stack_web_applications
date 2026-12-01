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
 * Modified by Harderick (2026-12-01): added 15 sample TV shows (1951 to 2023) as a second insert
 * with media_type 'tv_show' (some actors also appear in the movies or in two shows, so
 * the search can find one actor across both). The "already there" checks now match
 * on type too and ignore capital letters, like the unique index in schema.sql.
 * Output is now 29 rows.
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
  where lower(existing.title) = lower(seed.title)
    and existing.release_year = seed.release_year
    and existing.media_type = 'movie'
);

-- TV shows. release_year is the year the show first aired.
insert into public.movies (title, actors, release_year, media_type)
select seed.title, seed.actors, seed.release_year, 'tv_show'
from (
  values
    ('I Love Lucy',                       array['Lucille Ball', 'Desi Arnaz', 'Vivian Vance', 'William Frawley'],     1951),
    ('Star Trek',                         array['William Shatner', 'Leonard Nimoy', 'DeForest Kelley'],              1966),
    ('Bosom Buddies',                     array['Tom Hanks', 'Peter Scolari', 'Donna Dixon'],                        1980),
    ('Family Ties',                       array['Michael J. Fox', 'Meredith Baxter', 'Michael Gross'],               1982),
    ('Seinfeld',                          array['Jerry Seinfeld', 'Julia Louis-Dreyfus', 'Jason Alexander', 'Michael Richards'], 1989),
    ('Friends',                           array['Jennifer Aniston', 'Courteney Cox', 'Lisa Kudrow', 'Matt LeBlanc', 'Matthew Perry', 'David Schwimmer'], 1994),
    ('The Sopranos',                      array['James Gandolfini', 'Edie Falco', 'Lorraine Bracco'],                1999),
    ('Malcolm in the Middle',             array['Frankie Muniz', 'Bryan Cranston', 'Jane Kaczmarek'],                2000),
    ('The Office',                        array['Steve Carell', 'John Krasinski', 'Jenna Fischer'],                  2005),
    ('Breaking Bad',                      array['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],                        2008),
    ('Game of Thrones',                   array['Emilia Clarke', 'Kit Harington', 'Peter Dinklage'],                 2011),
    ('Stranger Things',                   array['Millie Bobby Brown', 'Winona Ryder', 'David Harbour'],              2016),
    ('The Mandalorian',                   array['Pedro Pascal', 'Gina Carano', 'Carl Weathers'],                     2019),
    ('Squid Game',                        array['Lee Jung-jae', 'Park Hae-soo', 'Wi Ha-joon'],                       2021),
    ('The Last of Us',                    array['Pedro Pascal', 'Bella Ramsey', 'Gabriel Luna'],                     2023)
) as seed (title, actors, release_year)
where not exists (
  select 1
  from public.movies existing
  where lower(existing.title) = lower(seed.title)
    and existing.release_year = seed.release_year
    and existing.media_type = 'tv_show'
);
