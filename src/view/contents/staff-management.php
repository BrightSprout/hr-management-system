<div class="staff-management-main">
    <div class="max-w-7xl mx-auto p-4">
        <!-- Header -->
        <div class=" bg-gray-50 rounded-2xl border border-gray-200 shadow-md p-5 mb-8">
            <div class="flex items-center gap-3 mb-2">
                <i data-lucide="users" class="h-8 w-8 text-blue-600"></i>
                <h1 class="text-3xl font-bold text-gray-900">Staff Management System</h1>
            </div>

            <p class="text-gray-600">Manage your organization's staff members</p>
        </div>

        <div class="bg-white rounded-lg shadow-sm border mb-6 p-6 border-gray-300">
            <div class="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                <div class="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                    <form method="GET" class="flex items-center gap-2">
                        <label class="text-sm font-medium text-gray-700">Filter by Role:</label>
                        <select name="role" id="select-roles"
                            class="border border-gray-300 rounded-md px-3 py-2 bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                            <option value="ALL">All Roles</option>
                            <option value="GMAC">GMAC</option>
                            <option value="SECRETARY">Secretary</option>
                            <option value="STAFFS">Staffs</option>
                        </select>
                    </form>
                    <div class="text-sm text-gray-600">
                        Showing <span class="total-employee-showing">5</span> of <span class="total-employee">6969</span> staff members
                    </div>
                </div>
                
                <div class="flex gap-x-6 items-end"> 
                  <button
                      id="showDraftsBtn"
                      class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2 transition-colors cursor-pointer">
                      <i data-lucide="file" class="h-4 w-4"></i>
                      <p>DRAFTS(<span class="drafts-total">0</span>)</p>
                  </button>
                  <button
                      id="addStaffBtn"
                      class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2 transition-colors cursor-pointer openStaff">
                      <i data-lucide="plus" class="h-4 w-4"></i>
                      Add Staff
                  </button>
                </div>
            </div>
        </div>

        <div class="overflow-x-auto">
            <div class="flex items-center justify-between my-4 pr-2">
                <h2 class="text-xl font-semibold text-gray-800">Staff List</h2>
                <div class="text-sm text-gray-600 flex gap-x-2 align-center">
                    <div class="flex items-end">
                      <p class="h-auto">Showing <span class="total-employee-showing font-medium">1</span> of <span class="total-employee font-medium">1</span> employees</p>
                    </div>
                    <div>
                      <input type="text" id="search-staff" placeholder="Search Staff..." class="rounded-xl bg-white text-gray-900 placeholder-gray-400 px-4 py-2 border border-gray-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 w-[15vw]" />
                    </div>
                </div>
            </div>
            <table class="w-full">
                <thead class="bg-gray-50">
                    <tr>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name
                        </th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email
                        </th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role
                        </th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone
                        </th>
                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Checked by</th>
                        <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions</th>
                    </tr>
                </thead>
                <tbody id="staffsContainer" class="bg-white divide-y divide-gray-200">
                </tbody>
            </table>
        </div>

    </div>
    
<div id="draft-modal" class="hidden backdrop-blur-md fixed inset-0 bg-opacity-50 flex items-center justify-center p-4" style="z-index:999;">
   <div class="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh] " style="position: relative; z-index: 100;">
     <!-- Header -->
     <div class="sticky top-0 bg-white border-b border-gray-100 px-8 py-6 rounded-t-3xl">
       <div class="flex justify-between items-center">
         <h2 class="text-2xl font-semibold text-gray-800">Employee Registration Drafts</h2>
         <button class="close-modal w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors cursor-pointer">
           <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
           </svg>
         </button>
       </div>
     </div>
     <div id="drafts-container" class="bg-gray-50 px-8 py-6 space-y-4 min-h-[60vh] max-h-[75vh] overflow-y-auto"></div>
   </div>
</div>
</div>
