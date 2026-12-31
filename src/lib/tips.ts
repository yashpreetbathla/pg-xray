/** Plain-English nudge for the mistakes newcomers hit most. `people`: the lesson uses that table, not only users. */
export function tip(error: string, sql = "", people = false): string | null {
  if (/null value in column "id"/.test(error)) return "Tip: this table has no automatic id, so include one, e.g. VALUES (7, 'zed', 'zed@x.dev', 5).";
  if (/duplicate key value/.test(error)) return "Tip: that id already exists. Pick a new one, or reset the table.";
  if (/relation ".*" does not exist/.test(error)) return people ? "Tip: look at the name of the table again. There are users and people here, and in the lesson about joins also orders." : "Tip: the table here is called users.";
  if (/column ".*" does not exist/.test(error)) return people ? "Tip: people has the columns id, name, city and country. A text needs a ' at the start and at the end." : "Tip: the columns are id, name, email and score. A text needs a ' at the start and at the end.";
  if (/already exists/.test(error)) return "Tip: you have made this one already. Pick another name, or throw the old one away with DROP.";
  if (/unterminated quoted string/.test(error)) return "Tip: a text needs a ' at the start and at the end, like 'ada'.";
  if (/syntax error/.test(error)) return /^\s*(select|insert|update|delete|with|begin|create|drop|alter|vacuum|analyze|explain|set|show|checkpoint|do|commit|rollback|table|values|truncate)\b/i.test(sql) ? "Tip: look at the word that Postgres names. The mistake is right there, or just before it." : "Tip: Postgres only understands SQL, not normal sentences. A question starts with SELECT, like: SELECT name FROM users;";
  return null;
}
