import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient";

function App() {
  const [session, setSession] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [hours, setHours] = useState("");
  const [deadline, setDeadline] = useState("");
  const [dailyCapacity, setDailyCapacity] = useState(4);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  useEffect(() => {
    if (session) fetchTasks();
  }, [session]);

  const fetchTasks = async () => {
    const { data } = await supabase.from("tasks").select("*");
    setTasks(data || []);
  };

  const addTask = async () => {
    if (!title || !hours || !deadline) return;

    await supabase.from("tasks").insert([
      {
        title,
        totalHours: parseFloat(hours),
        completed: 0,
        deadline,
        user_id: session.user.id,
      },
    ]);

    fetchTasks();
    setTitle("");
    setHours("");
    setDeadline("");
  };

  const updateProgress = async (task, value) => {
    if (!value) return;

    const newCompleted = Math.min(
      task.totalHours,
      task.completed + parseFloat(value)
    );

    await supabase
      .from("tasks")
      .update({ completed: newCompleted })
      .eq("id", task.id);

    fetchTasks();
  };

  const deleteTask = async (taskId) => {
    await supabase
      .from("tasks")
      .delete()
      .eq("id", taskId);

    fetchTasks();
  };

  const calculateDaysLeft = (deadline) => {
    const today = new Date();
    const due = new Date(deadline);
    return Math.max(
      1,
      Math.ceil((due - today) / (1000 * 60 * 60 * 24))
    );
  };

  const calculateStress = () => {
    let totalDailyRequired = 0;

    tasks.forEach((task) => {
      const daysLeft = calculateDaysLeft(task.deadline);
      const remaining =
        task.totalHours - task.completed;
      totalDailyRequired += remaining / daysLeft;
    });

    return Math.min(
      Math.round(
        (totalDailyRequired / dailyCapacity) * 100
      ),
      200
    );
  };

  const calculateWeeklyLoad = () => {
    return tasks
      .reduce((acc, task) => {
        const daysLeft =
          calculateDaysLeft(task.deadline);
        const remaining =
          task.totalHours - task.completed;
        return acc + (remaining / daysLeft) * 7;
      }, 0)
      .toFixed(1);
  };

  const stress = calculateStress();
  const weeklyLoad = calculateWeeklyLoad();

  const signUp = async () => {
    const email = prompt("Enter email:");
    const password = prompt("Enter password:");
    await supabase.auth.signUp({ email, password });
    alert("Check email to confirm signup.");
  };

  const signIn = async () => {
    const email = prompt("Enter email:");
    const password = prompt("Enter password:");
    await supabase.auth.signInWithPassword({
      email,
      password,
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-white">
        <h1 className="text-4xl font-bold mb-8">
          Study Copilot
        </h1>
        <div className="space-x-4">
          <button
            onClick={signUp}
            className="bg-blue-600 px-6 py-2 rounded-lg"
          >
            Sign Up
          </button>
          <button
            onClick={signIn}
            className="bg-green-600 px-6 py-2 rounded-lg"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-10">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">
          Study Copilot Dashboard
        </h1>
        <button
          onClick={signOut}
          className="bg-red-600 px-4 py-2 rounded-lg"
        >
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-10">
        <div className="bg-gray-800 p-6 rounded-xl">
          <h3 className="text-lg">Daily Capacity</h3>
          <input
            type="number"
            value={dailyCapacity}
            onChange={(e) =>
              setDailyCapacity(parseFloat(e.target.value))
            }
            className="bg-gray-700 p-2 mt-3 rounded-lg w-full"
          />
        </div>

        <div className="bg-gray-800 p-6 rounded-xl">
          <h3 className="text-lg">Stress Level</h3>
          <p
            className={`text-3xl font-bold mt-3 ${
              stress < 70
                ? "text-green-400"
                : stress < 120
                ? "text-yellow-400"
                : "text-red-400"
            }`}
          >
            {stress}%
          </p>
        </div>

        <div className="bg-gray-800 p-6 rounded-xl">
          <h3 className="text-lg">Weekly Load</h3>
          <p className="text-3xl font-bold mt-3">
            {weeklyLoad} hrs
          </p>
        </div>
      </div>

      <div className="bg-gray-800 p-6 rounded-xl mb-10">
        <div className="flex gap-4 flex-wrap">
          <input
            className="bg-gray-700 p-2 rounded-lg flex-1"
            placeholder="Task Name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            type="number"
            className="bg-gray-700 p-2 rounded-lg w-32"
            placeholder="Hours"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
          <input
            type="date"
            className="bg-gray-700 p-2 rounded-lg"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
          <button
            onClick={addTask}
            className="bg-blue-600 px-4 py-2 rounded-lg"
          >
            Add
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {tasks.map((task) => {
          const progress =
            (task.completed / task.totalHours) * 100;

          return (
            <div
              key={task.id}
              className="bg-gray-800 p-4 rounded-xl"
            >
              <h3 className="text-lg font-semibold">
                {task.title}
              </h3>

              <div className="w-full bg-gray-700 h-3 rounded mt-3">
                <div
                  className="bg-green-500 h-3 rounded"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>

              <div className="flex gap-2 mt-3">
                <input
                  type="number"
                  placeholder="Add hrs"
                  className="bg-gray-700 p-2 rounded-lg w-24"
                  onBlur={(e) =>
                    updateProgress(task, e.target.value)
                  }
                />

                <button
                  onClick={() =>
                    deleteTask(task.id)
                  }
                  className="bg-red-600 px-3 py-1 rounded"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
