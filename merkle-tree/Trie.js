/**
 * Seminar 2.5 Simple Trie
 */


class TrieNode {
    constructor(key) {
        this.key = key;
        this.children = {};
        this.isWord = false;
    }
}


class Trie {
    constructor() {
        this.root = new TrieNode(null);
    }

    insert(word) {
        let current = this.root;
        for (const key of word) {
            if (!Object.prototype.hasOwnProperty.call(current.children, key)) {
                current.children[key] = new TrieNode(key);
            }
            current = current.children[key];
        }
        current.isWord = true;
    }

    hasNode(word){
        let current = this.root;
        for (const key of word) {
            if (!Object.prototype.hasOwnProperty.call(current.children, key)) {
                return false;
            }
            current = current.children[key];
        }
        return current.isWord;
    }

    getAllNodes(){
        const nodes = [];
        const pending = Object.values(this.root.children);
        while (pending.length > 0) {
            const node = pending.shift();
            nodes.push(node);
            pending.unshift(...Object.values(node.children));
        }
        return nodes;
    }
}

module.exports = { Trie };
