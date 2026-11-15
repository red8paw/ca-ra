// The song list and the request list share their row layout. Full class names: Tailwind reads the source.

/** As wide as a row needs: the actions stay near their song on wide screens. */
export const adminList = "max-w-4xl divide-y divide-line border-y border-line";

/** Thumbnail, text, actions. On phones the actions go under the text, beside the thumbnail. */
export const adminRow =
  "grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[7rem_minmax(0,1fr)_auto]";

export const adminThumbnail = "w-28 rounded-lg max-sm:row-span-2";

/** The actions' cell: under the text on phones, at the right from 640 px. */
export const adminActions = "max-sm:col-start-2";
