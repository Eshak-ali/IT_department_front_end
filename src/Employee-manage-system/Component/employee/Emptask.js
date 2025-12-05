import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Employee } from "../../login-register/context";
import "../../CSS/task.css";
import { Link, Outlet } from "react-router-dom";

const Emptask = () => {
  const { person, fetched } = useContext(Employee);
  const [taskdata, setTaskdata] = useState([]);
  const [taskfield, setTaskfield] = useState([]);
  const [tabledata, setTabledata] = useState([]);

  // ⏱️ Timers and start times
  const [timers, setTimers] = useState({});
  const [taskStartTimes, setTaskStartTimes] = useState({});
  const [elapsedTimes, setElapsedTimes] = useState({});

  // Format milliseconds to HH:MM:SS
  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours ? hours + "h " : ""}${minutes ? minutes + "m " : ""}${
      seconds ? seconds + "s" : "0s"
    }`;
  };

  const columns = [
    {
      name: "Taskname",
      selector: (row) => row.name,
      sortable: true,
    },
    {
      name: "Description",
      selector: (row) => row.description,
    },
    {
      name: "Estimation",
      cell: (row) => (
        <span>{row.estimation ? `${row.estimation} ${row.time || ""}` : "-"}</span>
      ),
    },
    {
      name: "Running Time",
      cell: (row) => {
        if (row.status !== "doing") return "-";

        const elapsed = elapsedTimes[row._id] || 0;

        // Calculate expected duration
        let expectedMs = 0;
        const est = parseFloat(row.estimation) || 0;
        switch (row.time) {
          case "seconds":
            expectedMs = est * 1000;
            break;
          case "minutes":
            expectedMs = est * 60 * 1000;
            break;
          case "hours":
            expectedMs = est * 60 * 60 * 1000;
            break;
          default:
            expectedMs = 0;
        }

        const isOver = expectedMs > 0 && elapsed > expectedMs;
        const color = isOver ? "red" : "blue";

        return (
          <span style={{ color, fontWeight: 600 }}>
            {formatTime(elapsed)} {isOver && "⚠️"}
          </span>
        );
      },
    },
    {
      name: "Status",
      cell: (row) => (
        <h5
          className="m-0"
          style={{
            color:
              row.status === "pending"
                ? "darkorange"
                : row.status === "doing"
                ? "blue"
                : row.status === "completed"
                ? "green"
                : "red",
          }}
        >
          {row.status}
        </h5>
      ),
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="position-change">
          {row.status === "doing" || row.status === "completed" || row.status === "stop"
            ? null
            : (
              <button
                className="btn btn-primary border-primary"
                onClick={() => handledoing(row._id)}
              >
                Doing
              </button>
            )}

          {row.status === "completed" || row.status === "stop"
            ? null
            : (
              <button
                className="btn btn-success border-success"
                onClick={() => handlecomplete(row._id)}
              >
                Completed
              </button>
            )}

          {row.status === "stop" && (
            <h4 className="text-danger">Please do task properly</h4>
          )}
        </div>
      ),
      allowOverflow: true,
      ignoreRowClick: true,
      width: "250px",
    },
  ];

  useEffect(() => {
    taskfetch();
  }, []);

  const taskfetch = async () => {
    const res = await axios.get(`${process.env.REACT_APP_API}/employee/taskdetail`);
    if (res.data) {
      setTaskfield(res.data);
    }
  };

  useEffect(() => {
    const filter = taskfield.filter((item) => item.employeeid === person._id);
    setTaskdata(filter);
  }, [taskfield]);

  // Update elapsed times every second
  useEffect(() => {
    const interval = setInterval(() => {
      const updated = {};
      Object.keys(taskStartTimes).forEach((id) => {
        updated[id] = Date.now() - taskStartTimes[id];
      });
      setElapsedTimes(updated);
    }, 1000);
    return () => clearInterval(interval);
  }, [taskStartTimes]);

  // Start Doing Task
  const handledoing = async (id) => {
    try {
      const res = await axios.post(`${process.env.REACT_APP_API}/employee/taskstatus/${id}`);
      if (res.data) {
        alert("Task started");
        taskfetch();
        setTabledata([]);

        setTaskStartTimes((prev) => ({ ...prev, [id]: Date.now() }));

        const task = taskdata.find((t) => t._id === id);
        if (!task) return;

        let timeInMs = 0;
        const est = parseFloat(task.estimation) || 0;
        switch (task.time) {
          case "seconds":
            timeInMs = est * 1000;
            break;
          case "minutes":
            timeInMs = est * 60 * 1000;
            break;
          case "hours":
            timeInMs = est * 60 * 60 * 1000;
            break;
          default:
            timeInMs = 0;
        }

        if (timeInMs > 0) {
          const timeoutId = setTimeout(async () => {
            console.log(`Task ${task.name} time is up!`);
            alert(`Time’s up for ${task.name}! Performance decreased.`);
            taskfetch();
          }, timeInMs);
          setTimers((prev) => ({ ...prev, [id]: timeoutId }));
        }
      }
    } catch (error) {
      alert(error);
    }
  };

  // Complete Task
  const handlecomplete = async (id) => {
    try {
      const res = await axios.post(`${process.env.REACT_APP_API}/employee/completed/${id}`);
      if (res.data) {
        alert("Task marked as completed");

        const task = taskdata.find((t) => t._id === id);
        if (!task) return;

        if (timers[id]) {
          clearTimeout(timers[id]);
          setTimers((prev) => {
            const updated = { ...prev };
            delete updated[id];
            return updated;
          });
        }

        const start = taskStartTimes[id];
        let elapsed = 0;
        if (start) elapsed = Date.now() - start;

        let expectedTime = 0;
        const est = parseFloat(task.estimation) || 0;
        switch (task.time) {
          case "seconds":
            expectedTime = est * 1000;
            break;
          case "minutes":
            expectedTime = est * 60 * 1000;
            break;
          case "hours":
            expectedTime = est * 60 * 60 * 1000;
            break;
          default:
            expectedTime = 0;
        }

        if (elapsed && elapsed <= expectedTime) {
          await increasePerformance(task.employeeid, 15);
          alert("✅ Great job! Performance increased by 15.");
        } else {
          await decreasePerformance(task.employeeid, 10);
          alert("⚠️ You completed late. Performance decreased by 10.");
        }

        setTaskStartTimes((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });

        taskfetch();
        setTabledata([]);
      }
    } catch (error) {
      alert(error);
    }
  };

  const decreasePerformance = async (employeeId, amount = 10) => {
    try {
      let currentPerf = person.performance;
      if (currentPerf <= 0) currentPerf = 100;
      const newPerf = Math.max(currentPerf - amount, 0);
      const emp = { _id: employeeId, performance: newPerf };
      await performancefetch(emp);
    } catch (error) {
      console.error(error);
    }
  };

  const increasePerformance = async (employeeId, amount = 15) => {
    try {
      let currentPerf = person.performance;
      let newPerf = Math.min(currentPerf + amount, 100);
      const emp = { _id: employeeId, performance: newPerf };
      await performancefetch(emp);
    } catch (error) {
      console.error(error);
    }
  };

  const performancefetch = async (emp) => {
    try {
      const res = await axios.post(`${process.env.REACT_APP_API}/employee/performance`, emp);
      if (res.data) {
        await fetched();
        console.log("Performance updated successfully");
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetched();
  }, []);

  return (
    <div className="main-task">
      <h3 className="text-start mx-5 text-dark my-2">Task</h3>
      {person.position === "" ? (
        <p style={{ color: "black" }}>You didn’t get assigned any position</p>
      ) : (
        <div className="col-12 d-flex align-items-center justify-content-center pt-1 mt-1">
          <div className="profile-cart col-8 mt-5">
            <div className="task-img d-none d-md-flex">
              <img src={`${person.image}`} alt="name" />
            </div>

            <div className="task-img1 d-block d-md-none">
              <img src={`${person.image}`} alt="name" />
            </div>

            <div className="taskemp-details text-start p-2">
              <h3>{person.name}</h3>
              <p>{person.position}</p>
              <p className="d-inline-flex gap-3">
                Performance{" "}
                <h5
                  style={{
                    color:
                      person.performance === 5
                        ? "darkgreen"
                        : person.performance === 0
                        ? "red"
                        : "blue",
                  }}
                >
                  {person.performance}
                </h5>
              </p>
              <p className="d-flex gap-3 flex-wrap">
                <button className="bg-warning text-light p-1 rounded-3 btn">
                  <Link to="pending" className="nav-link">
                    Pending {taskdata.filter((item) => item.status === "pending").length}
                  </Link>
                </button>
                <button className="bg-danger text-light p-1 rounded-3 btn">
                  <Link to="timesup" className="nav-link">
                    Times Up {taskdata.filter((item) => item.status === "stop").length}
                  </Link>
                </button>
                <button className="bg-primary text-light p-1 rounded-3 btn">
                  <Link to="doing" className="nav-link">
                    Doing {taskdata.filter((item) => item.status === "doing").length}
                  </Link>
                </button>
                <button className="bg-success text-light p-1 rounded-3 btn">
                  <Link to="completed" className="nav-link">
                    Completed {taskdata.filter((item) => item.status === "completed").length}
                  </Link>
                </button>
              </p>
            </div>
          </div>
        </div>
      )}
      <h4 className="text-warning mt-2">
        Finish tasks before time runs out — delays affect your performance!
      </h4>
      <div>
        <Outlet context={{ taskdata, columns, tabledata, setTabledata }} />
      </div>
    </div>
  );
};

export default Emptask;
