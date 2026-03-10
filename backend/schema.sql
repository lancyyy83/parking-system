-- Saved parking system schema

-- Table: public.vehicle

-- DROP TABLE IF EXISTS public.vehicle;

CREATE TABLE IF NOT EXISTS public.vehicle
(
    vehicle_id integer NOT NULL DEFAULT nextval('vehicle_vehicle_id_seq'::regclass),
    plate_number character varying(50) COLLATE pg_catalog."default" NOT NULL,
    brand character varying(100) COLLATE pg_catalog."default" NOT NULL,
    model character varying(100) COLLATE pg_catalog."default" NOT NULL,
    color character varying(50) COLLATE pg_catalog."default",
    CONSTRAINT vehicle_pkey PRIMARY KEY (vehicle_id),
    CONSTRAINT vehicle_plate_number_key UNIQUE (plate_number)
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.vehicle
    OWNER to myappuser;


-- Table: public.reservation

-- DROP TABLE IF EXISTS public.reservation;

CREATE TABLE IF NOT EXISTS public.reservation (
    reservation_id integer NOT NULL DEFAULT nextval('reservation_reservation_id_seq'::regclass),
    vehicle_id integer,
    lot_id integer NOT NULL,
    space_id integer,
    start_at timestamp without time zone NOT NULL,
    end_at timestamp without time zone NOT NULL,
    status character varying(50) COLLATE pg_catalog."default" DEFAULT 'Active'::character varying,
    created_at timestamp without time zone DEFAULT now(),
    CONSTRAINT reservation_pkey PRIMARY KEY (reservation_id),
    CONSTRAINT reservation_lot_id_fkey FOREIGN KEY (lot_id)
        REFERENCES public.parkinglot (lot_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE,
    CONSTRAINT reservation_space_id_fkey FOREIGN KEY (space_id)
        REFERENCES public.parkingspace (space_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE CASCADE
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.reservation
    OWNER to myappuser;


-- Table: public.checkinevent

-- DROP TABLE IF EXISTS public.checkinevent;

CREATE TABLE IF NOT EXISTS public.checkinevent
(
    checkin_id integer NOT NULL DEFAULT nextval('checkinevent_checkin_id_seq'::regclass),
    reservation_id integer,
    vehicle_id integer,
    event_type character varying(10) COLLATE pg_catalog."default" NOT NULL,
    occurred_at timestamp without time zone NOT NULL,
    CONSTRAINT checkinevent_pkey PRIMARY KEY (checkin_id),
    CONSTRAINT checkinevent_reservation_id_fkey FOREIGN KEY (reservation_id)
        REFERENCES public.reservation (reservation_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT checkinevent_vehicle_id_fkey FOREIGN KEY (vehicle_id)
        REFERENCES public.vehicle (vehicle_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT checkinevent_event_type_check CHECK (event_type::text = ANY (ARRAY['Entry'::character varying, 'Exit'::character varying]::text[]))
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.checkinevent
    OWNER to myappuser;

-- Table: public.parkingspace

-- DROP TABLE IF EXISTS public.parkingspace;

CREATE TABLE IF NOT EXISTS public.parkingspace
(
    space_id integer NOT NULL DEFAULT nextval('parkingspace_space_id_seq'::regclass),
    lot_id integer,
    space_code character varying(50) COLLATE pg_catalog."default" NOT NULL,
    space_type character varying(20) COLLATE pg_catalog."default" NOT NULL,
    status character varying(50) COLLATE pg_catalog."default" DEFAULT 'Available'::character varying,
    CONSTRAINT parkingspace_pkey PRIMARY KEY (space_id),
    CONSTRAINT parkingspace_lot_id_fkey FOREIGN KEY (lot_id)
        REFERENCES public.parkinglot (lot_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,
    CONSTRAINT parkingspace_space_type_check CHECK (space_type::text = ANY (ARRAY['Reserved'::character varying, 'General'::character varying, 'ADA'::character varying, 'EV'::character varying]::text[]))
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.parkingspace
    OWNER to myappuser;

-- Table: public.parkinglot

-- DROP TABLE IF EXISTS public.parkinglot;

CREATE TABLE IF NOT EXISTS public.parkinglot
(
    lot_id integer NOT NULL DEFAULT nextval('parkinglot_lot_id_seq'::regclass),
    name character varying(255) COLLATE pg_catalog."default" NOT NULL,
    address text COLLATE pg_catalog."default",
    capacity integer NOT NULL,
    CONSTRAINT parkinglot_pkey PRIMARY KEY (lot_id),
    CONSTRAINT parkinglot_clinic_id_fkey FOREIGN KEY (clinic_id)
        REFERENCES public.clinic (clinic_id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE NO ACTION
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.parkinglot
    OWNER to myappuser;
