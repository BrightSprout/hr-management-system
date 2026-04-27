<div>
  <div class="max-w-7xl mx-auto p-4">
        <!-- Header -->
        <div class=" bg-gray-50 rounded-2xl border border-gray-200 shadow-md p-5 mb-8">
            <div class="flex items-center gap-3 mb-2">
                <i data-lucide="users" class="h-8 w-8 text-blue-600"></i>
                <h1 class="text-3xl font-bold text-gray-900">Access Management System</h1>
            </div>

            <p class="text-gray-600">Manage your organization's users roles and permissions</p>
        </div>
  </div>

  <div class="overflow-x-auto">
    <div class="flex items-center justify-between my-4 pr-2">
        <h2 class="text-xl font-semibold text-gray-800">User List</h2>
        <div class="text-sm text-gray-600 flex gap-x-2 align-center">
            <div class="flex items-end">
              <p class="h-auto">Showing <span class="total-user-showing font-medium">1</span> of <span class="total-user font-medium">1</span> users</p>
            </div>
            <div>
              <input type="text" id="search-user" placeholder="Search User..." class="border rounded-xl bg-white text-gray-900 placeholder-gray-400 px-4 py-2 border border-gray-300 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-300 w-[15vw]" />
            </div>
        </div>
    </div>
    <table class="w-full">
        <thead class="bg-gray-50">
            <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Full Name
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone
                </th>
                <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions</th>
            </tr>
        </thead>
        <tbody id="usersContainer" class="bg-white divide-y divide-gray-200">
        </tbody>
    </table>
  </div>

   <div id="edit-access-modal" class="hidden backdrop-blur-md fixed inset-0  bg-opacity-50 flex items-center justify-center p-4" style="z-index: 999;">
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-y-auto" style="position: relative; z-index: 100;">
      
      <!-- Header -->
      <div class="sticky top-0 bg-white border-b border-gray-100 px-8 py-6 rounded-t-3xl">
        <div class="flex justify-between items-center">
          <h2 class="text-2xl font-semibold text-gray-800">Edit User Access</h2>
          <button class="closeModalBtn w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>

      <!-- Form -->
      <div id="form-container" class="px-8 py-6 space-y-8">
        
        <!-- Basic Information -->
        <div class="space-y-6">
          <div class="flex">
            <div class="flex-1">
              <div class="font-bold text-lg"><span class="user-fullname">Manuel Enrike the 2nd</span></div>
              <div class="text-slate-500"><span class="user-name">@wowuser1</span></div>
            </div> 
            <div class="flex-1">
              <div><span class="font-semibold">Email:</span> <span class="user-email">manrique@gmail.com</span></div>
              <div><span class="font-semibold">Phone No:</span> <span class="user-phone">0934142141</span></div>
            </div> 
          </div>  
        </div>
        <div class="border-t border-gray-100 my-0 py-6">
          <button class="openAddRoleModal bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center gap-2 transition-colors cursor-pointer">
            <i data-lucide="plus" class="h-4 w-4"></i>
            Add Role </button> 
        </div>
        <div id="user-roles" class="border border-gray-100 p-6 space-y-4 max-h-[50vh] overflow-auto">
          <div>
            <div class="flex gap-x">
              <div class="flex-1 font-bold">
                HR
              </div> 
              <div class="flex flex-2 gap-x-2 items-center justify-between">
                <div class="border p-4 flex-1 flex flex-wrap gap-2">
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Manage Users
                  </div> 
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    View Users
                  </div> 
                </div>
                <div class="flex items-center gap-x-2">
                  <button class="bg-green-600 hover:bg-green-700 h-content px-4 py-2 text-white text-sm rounded-md flex items-center gap-1 transition-colors cursor-pointer">
                    <i data-lucide="plus" class="h-4 w-4"></i>
                    Add
                  </button> 
                  <button class="cursor-pointer bg-red-500 rounded-md p-2 hover:bg-red-700">
                    <i data-lucide="trash" class="h-4 w-4"></i>
                  </button>      
                </div>
              </div>
            </div>
          </div>
          <div>
            <div class="flex gap-x">
              <div class="flex-1 font-bold">
                GMAC
              </div> 
              <div class="flex flex-2 gap-x-2 items-center justify-between">
                <div class="border p-4 flex-1 flex flex-wrap gap-2">
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Manage Users
                  </div> 
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    View Users
                  </div> 
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Manage Requests
                  </div> 
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Manage Departments
                  </div> 
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Performance Statistics
                  </div> 
                </div>
                <div class="flex items-center gap-x-2">
                  <button class="bg-green-600 hover:bg-green-700 h-content px-4 py-2 text-white text-sm rounded-md flex items-center gap-1 transition-colors cursor-pointer">
                    <i data-lucide="plus" class="h-4 w-4"></i>
                    Add
                  </button> 
                  <button class="cursor-pointer bg-red-500 rounded-md p-2 hover:bg-red-700">
                    <i data-lucide="trash" class="h-4 w-4"></i>
                  </button>      
                </div>
              </div>
            </div>
          </div>
          <div class="bg-gray-100 h-0.5"></div>
          <div>
            <div class="flex gap-x">
              <div class="flex-1 font-bold">
                STAFF
              </div> 
              <div class="flex flex-2 gap-x-2 items-center justify-between">
                <div class="border p-4 flex-1 flex flex-wrap gap-2">
                  <div class="inline-block p-2 bg-orange-500 text-xs text-white font-bold">
                    Performance Statistics
                  </div> 
                </div>
                <div class="flex items-center gap-x-2">
                  <button class="bg-green-600 hover:bg-green-700 h-content px-4 py-2 text-white text-sm rounded-md flex items-center gap-1 transition-colors cursor-pointer">
                    <i data-lucide="plus" class="h-4 w-4"></i>
                    Add
                  </button> 
                  <button class="cursor-pointer bg-red-500 rounded-md p-2 hover:bg-red-700">
                    <i data-lucide="trash" class="h-4 w-4"></i>
                  </button>      
                </div>
              </div>
            </div>
          </div>
        </div>
        <!-- Actions -->
        <div class="sticky bottom-0 bg-white border-t border-gray-100 -mx-8 px-8 py-6 rounded-b-3xl">
          <div class="flex justify-end gap-3">
            <button type="button" class="cancelBtn cursor-pointer px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-700 font-medium transition-colors">Cancel</button>
            <button type="submit" class="saveBtn cursor-pointer px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-medium shadow-lg transition-all">Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div id="add-role-modal" class="hidden backdrop-blur-md fixed inset-0  bg-opacity-50 flex items-center justify-center p-4" style="z-index: 9999;">
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[95vh] overflow-y-auto" style="position: relative; z-index: 100;">
      <!-- Header -->
      <div class="sticky top-0 bg-white border-b border-gray-100 px-4 py-4 rounded-t-3xl">
        <div class="flex justify-between items-center">
          <h2 class="text-2xl font-semibold text-gray-800">Select Role</h2>
          <button class="closeModalBtn cursor-pointer w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>      
      
      <form class="flex justify-center p-6">
        <select id="available-roles" class="border w-full py-1">
          <option>Obama</option>
        </select>
      </form>
    </div>
  </div>
  <div id="edit-permissions-modal" class="hidden backdrop-blur-md fixed inset-0  bg-opacity-50 flex items-center justify-center p-4" style="z-index: 9999;">
    <div class="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-y-auto" style="position: relative; z-index: 100;">
      <!-- Header -->
      <div class="sticky top-0 bg-white border-b border-gray-100 px-4 py-4 rounded-t-3xl">
        <div class="flex justify-between items-center">
          <h2 class="text-2xl font-semibold text-gray-800">Add Permissions</h2>
          <button class="closeModalBtn cursor-pointer w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </button>
        </div>
      </div>      
      <div id="edit-permissions"> 
        <form class="flex justify-center p-6" data-type="permission">
          <div id="permissions-list" class="flex flex-wrap gap-x-2 gap-y-7">
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                View Employees
              </span>
            </label>
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                Manage Employees
              </span>
            </label>
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                Manage Users
              </span>
            </label>
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                View Users
              </span>
            </label>
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                Productivity Statistics
              </span>
            </label>
            <label class="cursor-pointer">
              <input type="checkbox" name="permissions" value="1" class="peer hidden" />
              <span class="px-5 py-3 rounded-sm border border-gray-300 text-gray-600 text-sm 
                peer-checked:bg-gray-500 peer-checked:text-white peer-checked:border-white-100
                transition-all duration-200">
                Manage Employees
              </span>
            </label>
          </div> 
        </form>
      </div>
      <!-- Actions -->
        <div class="sticky bottom-0 bg-white border-t border-gray-100  px-8 py-6 rounded-b-3xl">
          <div class="flex justify-end gap-3">
            <button type="button" class="cancelBtn cursor-pointer px-6 py-3 bg-gray-100 hover:bg-gray-200 rounded-xl text-gray-700 font-medium transition-colors">Cancel</button>
            <button type="submit" class="saveBtn cursor-pointer px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-medium shadow-lg transition-all">Save Changes</button>
          </div>
        </div>   
    </div>
  </div>
</div>
