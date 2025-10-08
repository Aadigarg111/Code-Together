import React from 'react';
import { useAuthStore } from '../stores/authStore';
import { Code2, Plus, Search, Star, Users, Clock } from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-dark-900">
      {/* Header */}
      <header className="glass border-b border-dark-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Code2 className="w-8 h-8 text-primary-500" />
              <h1 className="text-2xl font-bold gradient-text">Collaborative IDE</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <img
                  src={user?.avatar}
                  alt={user?.username}
                  className="w-10 h-10 rounded-full border-2 border-primary-500"
                />
                <div>
                  <p className="text-sm font-semibold text-white">{user?.username}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total Projects</p>
                <p className="text-3xl font-bold text-white mt-2">12</p>
              </div>
              <Code2 className="w-12 h-12 text-primary-500 opacity-50" />
            </div>
          </div>
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Collaborators</p>
                <p className="text-3xl font-bold text-white mt-2">8</p>
              </div>
              <Users className="w-12 h-12 text-green-500 opacity-50" />
            </div>
          </div>
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Starred</p>
                <p className="text-3xl font-bold text-white mt-2">5</p>
              </div>
              <Star className="w-12 h-12 text-yellow-500 opacity-50" />
            </div>
          </div>
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Active Today</p>
                <p className="text-3xl font-bold text-white mt-2">3</p>
              </div>
              <Clock className="w-12 h-12 text-blue-500 opacity-50" />
            </div>
          </div>
        </div>

        {/* Projects Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Your Projects</h2>
            <div className="flex gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search projects..."
                  className="pl-10 pr-4 py-2 bg-dark-800 border border-dark-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-white"
                />
              </div>
              <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors">
                <Plus className="w-5 h-5" />
                New Project
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Project Card Example */}
            <div className="glass rounded-lg p-6 hover:border-primary-500 border border-transparent transition-all cursor-pointer">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">
                    React Dashboard
                  </h3>
                  <p className="text-sm text-gray-400">
                    A modern admin dashboard built with React
                  </p>
                </div>
                <Star className="w-5 h-5 text-yellow-500" />
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                  JavaScript
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  3 collaborators
                </span>
              </div>
              <div className="text-xs text-gray-500">Updated 2 hours ago</div>
            </div>

            {/* Empty State */}
            <div className="glass rounded-lg p-12 flex flex-col items-center justify-center text-center border-2 border-dashed border-dark-600">
              <Plus className="w-12 h-12 text-gray-500 mb-4" />
              <p className="text-gray-400 mb-2">Create your first project</p>
              <button className="text-primary-500 hover:text-primary-400 text-sm font-semibold">
                Get Started →
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;
