CREATE TABLE "agent_session" (
	"channel" text PRIMARY KEY,
	"resume_from" jsonb NOT NULL
);
