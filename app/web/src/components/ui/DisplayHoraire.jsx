import { FaPills } from "react-icons/fa";
import { AiOutlineDelete, AiOutlineEdit } from "react-icons/ai";

export default function DisplayHoraire({ medication, time, handleDelete, handleEdit, deleting = false }) {
  return (
    <li className="p-5 border-gray-200 border bg-white rounded flex justify-between items-center gap-4">
      <div className="min-w-0">
        <h3 className="text-xl font-bold break-words">{medication}</h3>
        <p className="text-sm">{time}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button type="button" onClick={handleEdit} aria-label={`Modifier ${medication}`} className="text-blue-700 p-2 rounded hover:bg-blue-50">
          <AiOutlineEdit size={24} />
        </button>
        <button type="button" onClick={handleDelete} disabled={deleting} aria-label={`Supprimer ${medication}`} className="text-red-600 p-2 rounded hover:bg-red-50 disabled:opacity-50">
          <AiOutlineDelete size={24} />
        </button>
        <FaPills size={24} className="text-green-700" aria-hidden="true" />
      </div>
    </li>
  );
}
