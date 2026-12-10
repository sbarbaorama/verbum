# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS, no build step (PWA: manifest + service worker). Code published on GitHub Pages (public repo); user data synced to a separate private GitHub repo.

## Users

One student of a "liceo linguistico" (3rd year, Italy), on their own phone. Uses the app alone for personal study and review before tests. Italian is the source language; target languages are English, French and Spanish.

## Product Purpose

A personal vocabulary trainer: ships with a base vocabulary for a 3rd-year liceo linguistico (B1 level), shows for each word its translation in EN/FR/ES with synonyms, antonyms and example sentences, lets the student add words by hand (the app generates synonyms, antonyms and examples), and quizzes the student on how a word is said and how it is spelled. Success: the student knows and spells the words correctly at the test.

## Positioning

Three languages side by side from the same Italian word, built around the student's own school vocabulary, with spelling drilled explicitly (not just recognition).

## Operating Context

Used on a phone, often in short sessions (bus, before class), sometimes offline. Words are added during or after lessons.

## Capabilities and Constraints

- Base vocabulary bundled with the app, updatable later (from the private data repo).
- Manual word entry. No API key and no paid API: the app writes a request the student pastes into the Claude chat of their own subscription, then fills the form from the pasted reply.
- Word lists for school tests, bulk entry through the same chat route, six exercise types, daily goal and streak, mistake review, false friends, error reports on entries, automatic sync with the private repo.
- Data stays on the phone; optional sync to a private GitHub repo with a personal access token.
- Quiz modes: translation (Italian → target language, typed) and spelling (listen, then write).
- Accents: a wrong or missing accent counts as wrong, but the app says the mistake is only in the accent.
- Interface language: Italian.

## Evidence on Hand

No existing content beyond the base vocabulary written for this project (`data/base-vocab.json`). No testimonials or usage data.

## Product Principles

1. Writing the word beats recognizing it: quizzes ask for typed answers.
2. Every word is shown in context (examples), never as a bare pair.
3. The student owns their data: local first, private sync optional.
4. Works offline once installed.

## Accessibility & Inclusion

Readable on small screens, large touch targets, works with system text size; correct `lang` attributes on foreign words so speech and screen readers pronounce them properly.
