/*
 * Requests for the evaluation, with what the answer must show.
 *
 * ui       whether an interactive UI is the right answer
 * after    asked in the same chat, after that request
 * see      what must be on screen at the start:
 *            numbers  one of each group, whatever the unit
 *            text, words, notText
 *            notRows  words that no table may hold
 *            order    words that follow one another, as in a ranking
 *            chart    numbers in the charts, or one of each group; points: at
 *                     least so many
 *            chartType
 *            tabs     at least so many
 *            picture  a drawing made of SVG
 *            current  where the steps stand, if they are drawn as steps
 *            fresh    text that wasn't on screen before this step
 * steps    what the user does next, each with its own `see`:
 *            set      [label, value] pairs; setAny: change the first of a kind
 *            may      the same, for fields that a right answer may not have
 *            click    a button; ask: what it must put into the message box
 *            changed  the text on screen must differ from before
 *            moves    a picture must change by itself, if need be after a
 *                     click on a button that starts it
 *            drag     a picture must change when something in it is dragged
 */
import { requests as en } from './en.mjs';
import { requests as zh } from './zh.mjs';

export const requests = [...zh, ...en];
