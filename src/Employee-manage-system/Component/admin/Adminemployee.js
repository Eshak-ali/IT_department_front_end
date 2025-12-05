import React, { useState, useEffect, useContext } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import "../../CSS/adminemployee.css";
import { Employee } from "../../login-register/context";
import { Link, Outlet } from "react-router-dom";
import { BsPhone } from "react-icons/bs";

const Adminemployee = ({ setOption }) => {
  const [EmpDetails, setEmplDetails] = useState([""]);
  const [reject, setReject] = useState("");
  const [pos, setPos] = useState();
  const [employee, setEmployee] = useState("newemployee");
  const [use, setUse] = useState("");
  const [short, setShort] = useState();
  const [search, setSearch] = useState("");
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [increment, setIncrement] = useState(0);
  const [updateType, setUpdateType] = useState("percentage"); // "percentage" or "direct"
  const [percentValue, setPercentValue] = useState(0);
  const [directValue, setDirectValue] = useState("");
  const [previewSalary, setPreviewSalary] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("");

  useEffect(() => {
    empfetch();
    
  }, []);

  const empfetch = async () => {
    const res = await axios.get(`${process.env.REACT_APP_API}/employee/all`);
    if (res.data) {
      setEmplDetails(res.data);
    } else {
      alert("admin data error");
    }
  };

  useEffect(() => {
    setPos(
      EmpDetails.filter(
        (each) => each.status === "Removed" && each.position !== ""
      )
    );
  }, [EmpDetails]);

  const handleSalaryModal = async (emp) => {
    try {
      setSelectedEmp(emp);
      console.log(selectedEmp);

      const res = await axios.get(
        `${process.env.REACT_APP_API}/employee/taskdetail`
      );

      const allTasks = res.data;

      const empTasks = allTasks.filter((t) => t.employeeid === emp._id);

      setTasks(empTasks);
      console.log(allTasks);
      console.log(emp);

      calculateSuggestion(empTasks, emp.performance);
    } catch (error) {
      console.error("Error loading task details:", error);
      alert("Failed to load tasks");
    }
  };

  const calculateSuggestion = (empTasks, performance) => {
    const completed = empTasks.filter((t) => t.status === "completed").length;
    const incompleted = empTasks.filter((t) => t.status !== "completed").length;

    let suggested = performance / 10 + completed * 0.5 - incompleted * 0.3;
    console.log("Suggested increment before bounds:", suggested);
    if (suggested > 20) suggested = 20;
    if (suggested < 0) suggested = 0;

    setIncrement(suggested.toFixed(2));
    setPercentValue(suggested.toFixed(2));
  };
  const handleSalaryUpdate = async () => {
    try {
      let updatedSalary;

      if (updateType === "percentage") {
        updatedSalary =
          Number(selectedEmp.salary) +
          (Number(selectedEmp.salary) * Number(percentValue)) / 100;
      } else {
        updatedSalary = Number(selectedEmp.salary) + Number(directValue);
      }

      const historyEntry = {
        date: new Date().toLocaleString(),
        amount: updatedSalary,
        type:
          updateType === "percentage"
            ? `+${percentValue}%`
            : `+₹${directValue}`,
      };

      const res = await axios.post(
        `${process.env.REACT_APP_API}/employee/salaryupdate`,
        {
          _id: selectedEmp._id,
          salary: updatedSalary,
          history: historyEntry,
        }
      );

      if (res.data) {
        window.location.reload();
      }
    } catch (error) {
      console.error("Salary update failed:", error);
      alert("Update failed");
    }
  };

  const previewNewSalary = () => {
    let newSalary;

    if (updateType === "percentage") {
      newSalary =
        Number(selectedEmp.salary) +
        (Number(selectedEmp.salary) * Number(percentValue)) / 100;
    } else {
      newSalary = Number(selectedEmp.salary) + Number(directValue);
    }
    console.log(newSalary);
    console.log(updateType);
    console.log(percentValue);
    setPreviewSalary(newSalary);
  };

  const filteredHistory = selectedMonth
    ? selectedEmp.salaryHistory.filter((h) => {
        const [month, day, year] = new Date(h.date)
          .toLocaleDateString("en-GB")
          .split("/");

        // Format to yyyy-mm for comparison
        const historyMonth = `${year}-${month.padStart(2, "0")}`;

        return historyMonth === selectedMonth;
      })
    : selectedEmp?.salaryHistory;

  const columnsemp = [
    {
      name: "Name",
      selector: (row) => row.name,
      cell: (row) => (
        <div className="profile-emp">
          <span>
            <img
              src={row.image}
              alt={row.name}
              width={40}
              style={{ borderRadius: "50%" }}
            />
            <p>{row.name}</p>
          </span>
        </div>
      ),
    },
    { name: "Employee ID", selector: (row) => row.employeeid },
    { name: "Phone", selector: (row) => row.phone },
    { name: "Position", selector: (row) => row.position },
    {
      name: "Remove",
      cell: (row) =>
        row.position !== "" ? (
          <button
            className="btn btn-danger"
            data-bs-toggle="modal"
            data-bs-target="#exampleModalr"
            onClick={() => handlereject(row)}
          >
            Remove
          </button>
        ) : null,
    },
    {
      name: "Set Position",
      cell: (row) => (
        <button
          className="btn btn-success"
          data-bs-toggle="modal"
          data-bs-target="#exampleModalp"
          onClick={() => setReject(row)}
        >
          SetPosition
        </button>
      ),
    },
    {
      name: "salary package",
      cell: (row) =>
        row.position !== "" ? (
          <button
            className="btn btn-warning"
            data-bs-toggle="modal"
            data-bs-target="#exampleModalsalary"
            onClick={() => handleSalaryModal(row)}
          >
            update
          </button>
        ) : null,
    },
  ];

  // table heading name
  const columns = [
    {
      name: "Employee",
      selector: (row) => row.name,
      cell: (row) => (
        <div className="profile-emp d-flex">
          <span>
            <img src={`${row.image}`} alt="name" />
          </span>
          <span>{row.name}</span>
        </div>
      ),
      sortable: true,
    },
    {
      name: "Id",
      selector: (row) => row.employeeid,
      sortable: true,
    },
    {
      name: "phone",
      selector: (row) => row.phone,
      sortable: true,
    },
    {
      name: "Position",
      selector: (row) => row.position,
      sortable: true,
    },
    {
      name: "Action",
      cell: (row) => (
        <div className="position-change text-danger">
          {/* <button
            className="btn text-danger border-danger reject"
            data-bs-toggle="modal"
            data-bs-target="#exampleModalr"
            onClick={() => handlereject(row)}
          >
          Remove
          </button> */}
          <a href={`tel:${row.phone}`}>
            <BsPhone size={25} title="Call Employee" />
          </a>

          {/* <button
          //   className="btn text-success border-success position"
          //   data-bs-toggle="modal"
          //   data-bs-target="#exampleModalp"
          //   onClick={() => setReject(row)}
          // >
          //   Position
          // </button> */}
        </div>
      ),
      width: "200px",
      ignoreRowClick: true,
      allowOverflow: true,
    },
  ];

  // change employee old and new
  useEffect(() => {
    employeechange();
  }, [employee]);

  const employeechange = () => {
    const newemployee = document.getElementById("new-emp");
    const oldemployee = document.getElementById("old-emp");
    if (employee === "oldemployee") {
      newemployee.classList.remove("border-line");
      oldemployee.classList.add("border-line");
    } else {
      newemployee.classList.add("border-line");
      oldemployee.classList.remove("border-line");
    }
  };

  const handlereject = (each) => {
    setReject(each);
    setReject((prev) => ({ ...prev, status: "Removed" }));
  };

  const handleremove = async () => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_API}/employee/statusupdate`,
        reject
      );
      if (res.data) {
        await empfetch();
      }
    } catch (error) {
      alert(error);
    }
  };

  // set position.

  const UIdesing = () => {
    const adm = document.getElementById("web-developer");
    const testingEngineer = document.getElementById("testing-engineer");
    testingEngineer.checked = false;
    adm.checked = false;
    setReject((prev) => ({
      ...prev,
      position: "UI/UX Designer",
      salary: 24000,
    }));
  };

  const webDeveloper = () => {
    const testingEngineer = document.getElementById("testing-engineer");
    testingEngineer.checked = false;
    const uiuxDesigner = document.getElementById("ui-ux-designer");
    uiuxDesigner.checked = false;
    setReject((prev) => ({
      ...prev,
      position: "Web Developer",
      salary: 18000,
    }));
  };

  const testingEngineer = () => {
    const adm = document.getElementById("web-developer");
    adm.checked = false;
    const uiuxDesigner = document.getElementById("ui-ux-designer");
    uiuxDesigner.checked = false;
    setReject((prev) => ({
      ...prev,
      position: "Testing Engineer",
      salary: 20000,
    }));
  };

  // 1. SET POSITION
  const setposition = async () => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_API}/employee/position`,
        reject
      );

      if (res.data) {
        await empfetch();

        setPos(
          EmpDetails.filter(
            (each) => each.position !== "reject" && each.position !== ""
          )
        );

        // Update only performance — rest of reject stays the same
        setReject((prev) => ({
          ...prev,
          performance: 100,
        }));
      }
    } catch (error) {
      alert(error);
    }
  };
  useEffect(() => {
    if (reject._id && reject.performance === 100) {
      performancefetch();
    }
  }, [reject._id, reject.performance]); // <-- correct dependency
  const performancefetch = async () => {
    try {
      const body = {
        _id: reject._id,
        performance: reject.performance,
      };

      const res = await axios.post(
        `${process.env.REACT_APP_API}/employee/performance`,
        body
      );

      if (res.data) {
        await empfetch();
      }
    } catch (error) {
      alert(error);
    }
  };

  // search
  const handlesearch = (e) => {
    const search = e.target.value;
    const filter = EmpDetails.filter(
      (each) => each.position !== "reject" && each.position !== ""
    ).filter(
      (each) =>
        each.name.toLowerCase().includes(search.toLowerCase()) ||
        each.employeeid.toString().includes(search.toLowerCase())
    );
    setPos(filter);
  };
  const q = (search || "").toString().trim().toLowerCase();

  const filteredData = EmpDetails.filter(
    (each) => each.status !== "Removed" && each.position !== "reject"
  )
    .filter((each) => {
      if (!q) return true; // no search -> keep all

      // safe fields as strings
      const name = (each.name || "").toString().toLowerCase();
      const id = (each.employeeid || "").toString().toLowerCase();
      const phone = (each.phone ?? "").toString().toLowerCase();
      return name.includes(q) || id.includes(q) || phone.includes(q);
    })
    .sort((a, b) => {
      if ((a.position || "") === "" && (b.position || "") !== "") return -1;
      if ((a.position || "") !== "" && (b.position || "") === "") return 1;
      return 0;
    });

  return (
    <div className="col-12 main-adminemp text-dark ">
      <h2 className="mx-3">Employee Details</h2>
      <ul className="empposition mx-5">
        <li className="nav-item" id="new-emp">
          <button
            className="btn btn-transparent text-md-light"
            onClick={() => setEmployee("newemployee")}
          >
            Employee
          </button>
        </li>
        <li className="nav-item" id="old-emp">
          <button
            className="btn btn-transparent text-md-light"
            onClick={() => setEmployee("oldemployee")}
          >
            Past Employee
          </button>
        </li>
        <li className="nav-item bg-success" onClick={() => setEmployee("")}>
          <Link className="nav-link" to="salary">
            Salary{" "}
          </Link>{" "}
        </li>
      </ul>
      {employee === "newemployee" ? (
        <>
          <h3 className="text-info mt-2 mx-5"> Employee</h3>

          <div className="mx-5 col-11 col-md-6 pb-2">
            <input
              type="text"
              className="form-control"
              placeholder="Search Employee by Name or ID or Phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-responsive newemp mx-2 mx-md-5 col-11 col-md-10 col-xl-12">
            <DataTable
              columns={columnsemp}
              data={filteredData} // use your filteredData here
              pagination // enable pagination
              highlightOnHover // hover effect
              noDataComponent={
                // fallback if no rows
                <h4 className="text-danger text-center">No Data</h4>
              }
            />

            {/* <table className="table text-center">
        <thead>
          <tr>
            <th>Name</th>
            <th>Id</th>
            <th>Phone</th>
            <th>Position</th>
            <th>Remove</th>
            <th>Accept</th>
          </tr>
        </thead>

        <tbody>
          {filteredData.length === 0 ? (
            <>
              <tr>
                <td></td>
                <td></td>
                <td>
                  <h1 className="text-danger text-center mx-5">No Data</h1>
                </td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            </>
          ) : (
            <>
              {filteredData.map((each) => (
                <tr key={each.employeeid}>
                  <td className="profile-emp">
                    <span>
                      <img src={`${each.image}`} />
                      <p>{each.name}</p>
                    </span>
                  </td>

                  <td><p>{each.employeeid}</p></td>
                  <td><p>{each.phone}</p></td>
                  <td><p>{each.position}</p></td>

                  <td>
                    <button
                      className="btn btn-danger"
                      data-bs-toggle="modal"
                      data-bs-target="#exampleModalr"
                      onClick={() => handlereject(each)}
                    >
                      Remove
                    </button>
                  </td>

                  <td>
                    <button
                      className="btn btn-success"
                      data-bs-toggle="modal"
                      data-bs-target="#exampleModalp"
                      onClick={() => setReject(each)}
                    >
                      SetPosition
                    </button>
                  </td>
                </tr>
              ))}
            </>
          )}
        </tbody>
      </table> */}
          </div>
        </>
      ) : employee === "oldemployee" ? (
        <>
          <h3 className=" text-success  mx-5">Past Employee</h3>
          <ul className="empposition">
            <li id="cash-ier">
              <button
                className="btn btn-transparent text-dark"
                onClick={() =>
                  setPos(
                    EmpDetails.filter(
                      (each) => each.status === "Removed" && each.status !== ""
                    )
                  )
                }
              >
                All
              </button>
            </li>
            <li id="cash-ier">
              <button
                className="btn btn-transparent text-dark"
                onClick={() =>
                  setPos(
                    EmpDetails.filter(
                      (each) =>
                        each.status === "Removed" &&
                        each.position === "UI/UX Designer"
                    )
                  )
                }
              >
                UI/UX Designer
              </button>
            </li>
            <li id="sales-clerk">
              <button
                className="btn btn-transparent text-dark"
                onClick={() =>
                  setPos(
                    EmpDetails.filter(
                      (each) =>
                        each.status === "Removed" &&
                        each.position === "Web Developer"
                    )
                  )
                }
              >
                Web Developer
              </button>
            </li>
            <li id="testing-engineer">
              <button
                className="btn btn-transparent text-dark"
                onClick={() =>
                  setPos(
                    EmpDetails.filter(
                      (each) =>
                        each.status === "Removed" &&
                        each.position === "Testing Engineer"
                    )
                  )
                }
              >
                Testing Engineer
              </button>
            </li>
          </ul>

          <div id="carouselExample" class="carousel slide mt-5">
            <div class="carousel-inner">
              {EmpDetails.map(
                (each) =>
                  each.status !== "Removed" && each.position !== "reject"
              ).length === 0 ? (
                <div class="carousel-item active">
                  <h1 className="text-center text-bold text-danger">No Data</h1>
                </div>
              ) : (
                <>
                  <div className="text-end mx-5">
                    {" "}
                    <input
                      type="text"
                      role="searchbox"
                      onChange={(e) => handlesearch(e)}
                    />
                  </div>
                  <div className="data-table mt-5 mx-4 table-responsive col-12 col-md-11 col-xl-12">
                    <DataTable
                      columns={columns}
                      data={pos}
                      pagination
                      highlightOnHover
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
        <Outlet />
      )}
      <div
        className="modal fade"
        id="exampleModalsalary"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content p-3">
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              style={{ position: "absolute", top: "10px", right: "10px" }}
            ></button>

            {selectedEmp && (
              <>
                <h4 className="text-center mb-3">Salary Update</h4>

                <p>
                  <b>Name:</b> {selectedEmp.name}
                </p>
                <p>
                  <b>Position:</b> {selectedEmp.position}
                </p>

                <p>
                  <b>Completed Tasks:</b>{" "}
                  {tasks.filter((t) => t.status === "completed").length}
                </p>

                <p>
                  <b>Performance:</b> {selectedEmp.performance}%
                </p>

                <hr />

                {/* Radio Buttons */}
                <div className="mb-2">
                  <label>
                    <b>Select Update Type</b>
                  </label>
                  <br />
                  <input
                    type="radio"
                    name="salaryType"
                    value="percentage"
                    checked={updateType === "percentage"}
                    onChange={() => setUpdateType("percentage")}
                  />{" "}
                  Percentage Increment (%)
                  <br />
                  <input
                    type="radio"
                    name="salaryType"
                    value="direct"
                    checked={updateType === "direct"}
                    onChange={() => setUpdateType("direct")}
                  />{" "}
                  Direct Amount (₹)
                </div>

                {/* Percentage Input */}
                {updateType === "percentage" && (
                  <div>
                    <label>
                      <b>Increment % (max 20%)</b>
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      max="20"
                      min="0"
                      value={increment}
                      onChange={(e) => setPercentValue(e.target.value)}
                    />
                  </div>
                )}

                {/* Direct Amount Input */}
                {updateType === "direct" && (
                  <div>
                    <label>
                      <b>Add Amount (₹)</b>
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      value={directValue}
                      onChange={(e) => setDirectValue(e.target.value)}
                    />
                  </div>
                )}

                {/* Preview Salary */}
                <button
                  className="btn btn-info mt-3"
                  onClick={previewNewSalary}
                >
                  Preview Salary
                </button>

                {previewSalary !== null && (
                  <p className="mt-2 text-primary">
                    <b>New Salary Preview:</b> ₹{previewSalary}
                  </p>
                )}

                <button
                  className="btn btn-success mt-3"
                  onClick={handleSalaryUpdate}
                >
                  Update Salary
                </button>
                {selectedEmp?.salaryHistory?.length > 0 && (
                  <>
                    <hr />
                    <h5>Salary Update History</h5>

                    {/* Month Filter */}
                    <div className="mb-2">
                      <label>
                        <b>Filter by Month</b>
                      </label>
                      <input
                        type="month"
                        className="form-control"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                      />
                    </div>
                  </>
                )}
                {/* History Section */}
                {selectedEmp?.salaryHistory?.length > 0 && (
                  <>
                    <hr />
                    <h5>Salary Update History</h5>

                    {filteredHistory.length > 0 ? (
                      filteredHistory.map((h, i) => (
                        <div key={i} className="p-2 mb-2 border rounded">
                          <div>
                            <b>Date:</b> {h.date}
                          </div>
                          <div>
                            <b>Salary:</b> ₹{h.oldSalary} →{" "}
                            <b>₹{h.newSalary}</b>
                          </div>
                          <div>
                            <b>Change:</b> {h.changeType} ({h.changeValue})
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-danger mt-2">
                        <b>No increments in this month</b>
                      </p>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      

      {/* modal reject*/}
      <div
        class="modal fade index"
        id="exampleModalr"
        tabindex="-1"
        aria-labelledby="exampleModalLabel"
        aria-hidden="true"
      >
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h1 class="modal-title fs-5 text-dark" id="exampleModalLabel">
                Conform Message
              </h1>
              <button
                type="button"
                class="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div class="modal-body text-dark">
              Are you sure Do you want to remove {reject?.name}
            </div>
            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-success"
                data-bs-dismiss="modal"
              >
                close
              </button>
              <button
                type="button"
                class="btn btn-danger"
                data-bs-dismiss="modal"
                onClick={handleremove}
              >
                yes Remove
              </button>
            </div>
          </div>
        </div>
      </div>
      {/*  */}

      {/* position set position */}
      <div
        class="modal fade index"
        id="exampleModalp"
        tabindex="-1"
        aria-labelledby="exampleModalLabel"
        aria-hidden="true"
      >
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h1
                class="modal-title fs-5 text-dark text-bold"
                id="exampleModalLabel"
              >
                Position
              </h1>
              <button
                type="button"
                class="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div class="modal-body">
              <ul className="text-center text-dark position-list">
                <li className="inner-list">
                  <input id="ui-ux-designer" type="radio" onClick={UIdesing} />
                  UI/UX Designer
                </li>
                <li className="inner-list">
                  <input
                    id="web-developer"
                    type="radio"
                    onClick={webDeveloper}
                  />
                  Web Developer
                </li>
                <li className="inner-list">
                  <input
                    id="testing-engineer"
                    type="radio"
                    onClick={testingEngineer}
                  />
                  Testing Engineer
                </li>
              </ul>
            </div>
            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-danger"
                data-bs-dismiss="modal"
              >
                Close
              </button>
              <button
                type="button"
                class="btn border-success text-success"
                data-bs-dismiss="modal"
                onClick={setposition}
              >
                Set
              </button>
            </div>
          </div>
        </div>
      </div>
      {/*  */}
    </div>
  );
};

export default Adminemployee;
