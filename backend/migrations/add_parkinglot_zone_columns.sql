-- Run this once to add vehicle_type, rows, cols to parkinglot (for zone display and grid size).
ALTER TABLE public.parkinglot ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(50) DEFAULT 'Car';
ALTER TABLE public.parkinglot ADD COLUMN IF NOT EXISTS rows INTEGER;
ALTER TABLE public.parkinglot ADD COLUMN IF NOT EXISTS cols INTEGER;
