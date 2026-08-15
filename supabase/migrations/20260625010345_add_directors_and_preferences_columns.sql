/*
# Add directors JSONB and preferences JSONB columns

## Overview
Adds two JSONB columns to support frontend features:
1. `companies.directors` — JSONB array of director names, persisted from ProfileScreen
2. `companies.preferences` — JSONB object for integration toggle states and settings

## Changes
- ALTER TABLE companies: ADD COLUMN directors jsonb DEFAULT '[]'
- ALTER TABLE companies: ADD COLUMN preferences jsonb DEFAULT '{}'

## Security
- No new RLS policies needed — existing company owner policies cover these columns
- No data loss — columns are additive with safe defaults
*/

ALTER TABLE companies ADD COLUMN IF NOT EXISTS directors jsonb DEFAULT '[]';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS preferences jsonb DEFAULT '{}';
