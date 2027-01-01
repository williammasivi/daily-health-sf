import { FaPills } from "react-icons/fa";
import { AiOutlineDelete, AiOutlineEdit } from "react-icons/ai";

export default function DisplayHoraire({ medication, time, handleDelete, handleEdit, deleting = false }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded border border-gray-200 bg-white p-4">
      <div className="min-w-0">
        <h3 className="break-words text-lg font-semibold">{medication}</h3>
        <p className="text-sm text-gray-600">{time}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={handleEdit} aria-label={`Modifier ${medication}`} className="rounded p-2 text-blue-700 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600">
          <AiOutlineEdit size={22} />
        </button>
        <button type="button" onClick={handleDelete} disabled={deleting} aria-label={`Supprimer ${medication}`} className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600">
          <AiOutlineDelete size={22} />
        </button>
        <FaPills size={22} className="text-green-700" aria-hidden="true" />
      </div>
    </li>
  );
}
