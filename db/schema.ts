import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const entries=sqliteTable('entries',{day:text().notNull(),slot:integer().notNull(),value:integer().notNull()},t=>[primaryKey({columns:[t.day,t.slot]})])
export const sessions=sqliteTable('sessions',{digest:text().primaryKey(),expires:integer().notNull()})
export const attempts=sqliteTable('attempts',{bucket:integer().primaryKey(),tries:integer().notNull()})
