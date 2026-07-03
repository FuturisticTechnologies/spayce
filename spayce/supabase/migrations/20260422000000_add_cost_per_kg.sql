-- Add cost fields to spaces table
ALTER TABLE public.spaces
ADD COLUMN cost_per_kg numeric,
ADD COLUMN currency text,
ADD CONSTRAINT check_cost_positive CHECK (cost_per_kg IS NULL OR cost_per_kg > 0),
ADD CONSTRAINT check_currency_code CHECK (currency IS NULL OR char_length(currency) = 3);
